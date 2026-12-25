"""SaaS administration endpoints. Every route is restricted to super_admin."""
import re
import uuid
from decimal import Decimal
from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field
from lib.audit import AuditActor, write_audit
from lib.company_levels import company_level_for, employee_limit_for, sync_company_metrics
from lib.db import db
from lib.security import UserContext, client_ip, hash_password, require_roles
from lib.timeutil import local_today, now_utc, valid_timezone
from lib.ratelimit import consume_rate_limit

router = APIRouter(prefix="/saas", tags=["saas"])
SUPER_ADMIN = require_roles("super_admin")
PLATFORM_COMPANY_ID = "pontoflow-platform"

class CompanyCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    cnpj: str | None = Field(default=None, max_length=32)
    timezone: str = Field(default="America/Belem", max_length=80)
    admin_name: str = Field(min_length=2, max_length=120)
    admin_email: EmailStr
    admin_password: str = Field(min_length=6, max_length=72)

class CompanyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    cnpj: str | None = Field(default=None, max_length=32)
    timezone: str | None = Field(default=None, max_length=80)
    status: str | None = Field(default=None, pattern="^(ativa|inativa)$")
    plan_id: str | None = None
    plan_started_at: str | None = Field(default=None, max_length=10)
    plan_expires_at: str | None = Field(default=None, max_length=10)

_UNSET = object()


def _iso_date(value: str | None, label: str) -> str | None:
    """Valida 'AAAA-MM-DD' (vazio ou None = sem data) e devolve a data em ISO."""
    if value is None:
        return None
    text = value.strip()
    if not text:
        return None
    try:
        return date.fromisoformat(text).isoformat()
    except ValueError:
        raise HTTPException(status_code=400, detail=f"{label} inválida. Use o formato AAAA-MM-DD.")


def _add_one_year(day: date) -> date:
    try:
        return day.replace(year=day.year + 1)
    except ValueError:  # 29 de fevereiro em ano não bissexto
        return day.replace(year=day.year + 1, day=28)


def _resolve_plan_window(doc: dict, current_plan_id: str | None, started_in, expires_in, plan_id_given: bool) -> tuple[str | None, str | None]:
    """Calcula início e vencimento da vigência do plano (AAAA-MM-DD ou None)."""
    started = doc.get("plan_started_at")
    expires = doc.get("plan_expires_at")
    if started_in is not _UNSET:
        started = _iso_date(started_in, "Data de início")
    if expires_in is not _UNSET:
        expires = _iso_date(expires_in, "Data de vencimento")
    # Primeira atribuição de plano: vigência padrão de 1 ano a partir de hoje.
    default_start = plan_id_given and bool(current_plan_id) and not doc.get("plan_started_at") and started_in is _UNSET
    if default_start:
        started = local_today(doc.get("timezone")).isoformat()
    if started and not expires and (started_in is not _UNSET or default_start):
        expires = _add_one_year(date.fromisoformat(started)).isoformat()
    if not current_plan_id:
        started = None
        expires = None
    if started and expires and expires < started:
        raise HTTPException(status_code=400, detail="A data de vencimento deve ser igual ou posterior à data de início.")
    return started, expires

class PlanIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    employee_limit: int | None = Field(default=None, ge=1)
    monthly_price: Decimal = Field(ge=0, le=1000000, max_digits=10, decimal_places=2)
    features: list[str] = Field(default_factory=list, max_length=30)
    active: bool = True
    # Read old clients during rollout; commercial plans no longer have employee ranges.
    min_employees: int | None = Field(default=None, ge=0)
    max_employees: int | None = Field(default=None, ge=0)
    billing: str = Field(default="mensal", pattern="^(mensal|vitalicio)$")
    price_on_request: bool = False
    maintenance_note: str | None = Field(default=None, max_length=300)


def _requested_employee_limit(payload: PlanIn) -> int | None:
    if "employee_limit" in payload.model_fields_set:
        return payload.employee_limit
    return payload.max_employees


class QuoteRequestIn(BaseModel):
    company_name: str = Field(min_length=2, max_length=120)
    contact_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=8, max_length=30)
    employee_count: int = Field(ge=0, le=1000000)
    message: str | None = Field(default=None, max_length=1000)
    website: str | None = Field(default=None, max_length=200)
    privacy_accepted: bool = False


class QuoteRequestUpdate(BaseModel):
    status: str = Field(pattern="^(novo|em_atendimento|respondido|arquivado)$")

def _company_out(doc: dict, metrics: dict, admins: list[dict]) -> dict:
    level = metrics["company_level_details"]
    return {
        "id": doc["id"], "company_id": doc["id"],
        "name": doc.get("name", ""), "company_name": doc.get("name", ""),
        "cnpj": doc.get("cnpj"), "timezone": doc.get("timezone", "America/Belem"),
        "status": doc.get("status", "ativa"), "company_status": doc.get("status", "ativa"),
        "created_at": doc.get("created_at"),
        "employee_count": metrics["employee_count"],
        "active_employee_count": metrics["active_employee_count"],
        "company_level": metrics["company_level"],
        "company_level_key": metrics["company_level_key"],
        "company_level_min_employees": level["min_employees"],
        "company_level_max_employees": level["max_employees"],
        "company_level_description": level["description"],
        "employee_limit": metrics["employee_limit"],
        "subscription_plan": metrics["subscription_plan"],
        "plan_id": doc.get("plan_id"),
        "plan_started_at": doc.get("plan_started_at"),
        "plan_expires_at": doc.get("plan_expires_at"),
        "admin_name": admins[0].get("name") if admins else None,
        "admin_email": admins[0].get("email") if admins else None,
    }

@router.post("/quote-requests", status_code=201)
async def create_quote_request(payload: QuoteRequestIn, request: Request):
    if payload.website:
        return {"id": "", "status": "novo", "created_at": now_utc()}
    ip = client_ip(request) or "unknown"
    if await consume_rate_limit("quote", ip, 5, 3600):
        raise HTTPException(status_code=429, detail="Limite atingido. Tente novamente mais tarde.")
    if not payload.privacy_accepted:
        raise HTTPException(status_code=422, detail="É necessário aceitar o aviso de privacidade.")
    now = now_utc()
    doc = {
        "id": uuid.uuid4().hex,
        "company_name": payload.company_name.strip(),
        "contact_name": payload.contact_name.strip(),
        "email": str(payload.email).lower().strip(),
        "phone": payload.phone.strip(),
        "employee_count": payload.employee_count,
        "message": (payload.message or "").strip() or None,
        "status": "novo",
        "privacy_version": "2026-11-30",
        "privacy_accepted_at": now,
        "created_at": now,
        "expires_at": now + timedelta(days=180),
    }
    await db.saas_quote_requests.insert_one(dict(doc))
    return {"id": doc["id"], "status": doc["status"], "created_at": doc["created_at"]}

@router.get("/quote-requests")
async def list_quote_requests(user: UserContext = Depends(SUPER_ADMIN)):
    return await db.saas_quote_requests.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)

@router.get("/overview")
async def overview(user: UserContext = Depends(SUPER_ADMIN)):
    return {"companies": await db.companies.count_documents({"id": {"$ne": PLATFORM_COMPANY_ID}}), "active_companies": await db.companies.count_documents({"id": {"$ne": PLATFORM_COMPANY_ID}, "status": "ativa"}), "employees": await db.employees.count_documents({}), "active_employees": await db.employees.count_documents({"status": "ativo"}), "plans": await db.saas_plans.count_documents({})}

@router.get("/companies")
async def list_companies(q: str | None = None, user: UserContext = Depends(SUPER_ADMIN)):
    query: dict = {"id": {"$ne": PLATFORM_COMPANY_ID}}
    if q and q.strip():
        safe = re.escape(q.strip()[:100])
        query["$or"] = [
            {"name": {"$regex": safe, "$options": "i"}},
            {"cnpj": {"$regex": safe, "$options": "i"}},
        ]
    docs = await db.companies.find(query).sort("created_at", -1).to_list(1000)
    result = []
    for doc in docs:
        metrics = await sync_company_metrics(doc["id"])
        admins = await db.users.find({"company_id": doc["id"], "role": "admin"}).sort("created_at", 1).to_list(1)
        result.append(_company_out(doc, metrics, admins))
    return result

@router.post("/companies", status_code=201)
async def create_company(payload: CompanyCreate, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    if not valid_timezone(payload.timezone):
        raise HTTPException(status_code=400, detail="Fuso horário inválido.")
    email = str(payload.admin_email).lower().strip()
    if await db.users.find_one({"email": email}): raise HTTPException(status_code=409, detail="Este e-mail já está cadastrado.")
    company_id = uuid.uuid4().hex
    doc = {"id": company_id, "name": payload.name.strip(), "cnpj": payload.cnpj or None, "timezone": payload.timezone, "status": "ativa", "plan_id": None, "created_at": now_utc()}
    await db.companies.insert_one(dict(doc))
    admin = {"id": uuid.uuid4().hex, "company_id": company_id, "name": payload.admin_name.strip(), "email": email, "password_hash": hash_password(payload.admin_password), "role": "admin", "employee_id": None, "status": "ativo", "created_at": now_utc()}
    await db.users.insert_one(admin)
    metrics = await sync_company_metrics(company_id)
    await write_audit(company_id=company_id, actor=AuditActor(id=user.id, name=user.name, role=user.role), action="EMPRESA_CRIADA", resource="company", resource_id=company_id, after={"name": doc["name"], "admin_email": email}, ip=client_ip(request))
    return _company_out(doc, metrics, [admin])

@router.patch("/companies/{company_id}")
async def update_company(company_id: str, payload: CompanyUpdate, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    doc = await db.companies.find_one({"id": company_id})
    if not doc: raise HTTPException(status_code=404, detail="Empresa não encontrada.")
    changes = payload.model_dump(exclude_unset=True)
    if "plan_id" in changes and not changes["plan_id"]: changes["plan_id"] = None
    if "timezone" in changes and changes["timezone"] is not None and not valid_timezone(changes["timezone"]):
        raise HTTPException(status_code=400, detail="Fuso horário inválido.")
    plan_id = changes.get("plan_id")
    if plan_id:
        plan = await db.saas_plans.find_one({"id": plan_id})
        if not plan:
            raise HTTPException(status_code=400, detail="Plano não encontrado.")
        if not plan.get("active", True):
            raise HTTPException(status_code=400, detail="Não é possível vincular um plano inativo.")
        active_count = await db.employees.count_documents({"company_id": company_id, "status": "ativo"})
        employee_limit = employee_limit_for(plan)
        if employee_limit is not None and active_count > employee_limit:
            raise HTTPException(status_code=409, detail="A equipe ativa excede o limite deste plano.")
    started_in = changes.pop("plan_started_at", _UNSET)
    expires_in = changes.pop("plan_expires_at", _UNSET)
    current_plan_id = changes["plan_id"] if "plan_id" in changes else doc.get("plan_id")
    started, expires = _resolve_plan_window(doc, current_plan_id, started_in, expires_in, "plan_id" in changes)
    changes["plan_started_at"] = started
    changes["plan_expires_at"] = expires
    changes["updated_at"] = now_utc()
    await db.companies.update_one({"id": company_id}, {"$set": changes})
    await write_audit(company_id=company_id, actor=AuditActor(id=user.id, name=user.name, role=user.role), action="EMPRESA_ATUALIZADA", resource="company", resource_id=company_id, before={k: doc.get(k) for k in changes}, after=changes, ip=client_ip(request))
    updated = {**doc, **changes}
    metrics = await sync_company_metrics(company_id)
    admins = await db.users.find({"company_id": company_id, "role": "admin"}).sort("created_at", 1).to_list(1)
    return _company_out(updated, metrics, admins)

@router.get("/employees")
async def list_employees(company_id: str | None = None, q: str | None = None, user: UserContext = Depends(SUPER_ADMIN)):
    query: dict = {}
    if company_id:
        query["company_id"] = company_id
    if q and q.strip():
        safe = re.escape(q.strip()[:100])
        query["$or"] = [
            {"name": {"$regex": safe, "$options": "i"}},
            {"matricula": {"$regex": safe, "$options": "i"}},
            {"email": {"$regex": safe, "$options": "i"}},
        ]
    docs = await db.employees.find(query).sort("name", 1).to_list(2000)
    company_docs = await db.companies.find({}).to_list(1000)
    names = {c["id"]: c.get("name", "") for c in company_docs}
    return [{"id": d["id"], "company_id": d["company_id"], "company_name": names.get(d["company_id"], ""), "name": d.get("name", ""), "cpf_masked": _mask_cpf(d.get("cpf", "")), "matricula": d.get("matricula", ""), "email": d.get("email"), "cargo": d.get("cargo"), "department": d.get("department"), "status": d.get("status", "ativo"), "access_role": d.get("access_role", "funcionario"), "created_at": d.get("created_at")} for d in docs]

def _mask_cpf(cpf: str) -> str:
    digits = "".join(c for c in cpf if c.isdigit())
    return f"***.***.{digits[6:9]}-**" if len(digits) == 11 else "***"

def _plan_out(doc: dict) -> dict:
    return {
        "id": doc["id"],
        "name": doc.get("name", ""),
        "employee_limit": employee_limit_for(doc),
        # Transitional aliases for clients that loaded the previous bundle.
        "min_employees": 0,
        "max_employees": employee_limit_for(doc),
        "monthly_price": 0.0 if doc.get("price_on_request") else float(doc.get("monthly_price", 0)),
        "features": doc.get("features") or [],
        "active": doc.get("active", True),
        "billing": doc.get("billing", "mensal"),
        "price_on_request": bool(doc.get("price_on_request", False)),
        "maintenance_note": doc.get("maintenance_note"),
        "created_at": doc.get("created_at"),
        "updated_at": doc.get("updated_at"),
    }


@router.get("/plans")
async def list_plans(user: UserContext = Depends(SUPER_ADMIN)):
    docs = await db.saas_plans.find({}).sort("name", 1).to_list(500)
    plans = [_plan_out(doc) for doc in docs]
    plans.sort(key=lambda p: (p.get("billing") == "vitalicio", p.get("employee_limit") or 0, p.get("name", "")))
    return plans


def _plan_pricing(payload: PlanIn) -> tuple[float, str, bool, str | None]:
    price = 0.0 if payload.price_on_request else float(payload.monthly_price)
    note = (payload.maintenance_note or "").strip() or None
    return price, payload.billing, payload.price_on_request, note


@router.post("/plans", status_code=201)
async def create_plan(payload: PlanIn, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    now = now_utc()
    features = list(dict.fromkeys(feature.strip() for feature in payload.features if feature.strip()))
    price, billing, on_request, maintenance_note = _plan_pricing(payload)
    doc = {
        "id": uuid.uuid4().hex,
        "name": payload.name.strip(),
        "employee_limit": _requested_employee_limit(payload),
        "monthly_price": price,
        "features": features,
        "active": payload.active,
        "billing": billing,
        "price_on_request": on_request,
        "maintenance_note": maintenance_note,
        "created_at": now,
        "updated_at": now,
    }
    await db.saas_plans.insert_one(dict(doc))
    await write_audit(
        company_id=user.company_id,
        actor=AuditActor(id=user.id, name=user.name, role=user.role),
        action="PLANO_CRIADO",
        resource="saas_plan",
        resource_id=doc["id"],
        after={"name": doc["name"], "employee_limit": doc["employee_limit"], "monthly_price": str(doc["monthly_price"]), "features": features, "billing": billing, "price_on_request": on_request, "maintenance_note": maintenance_note},
        ip=client_ip(request),
    )
    return _plan_out(doc)


@router.patch("/plans/{plan_id}")
async def update_plan(plan_id: str, payload: PlanIn, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    doc = await db.saas_plans.find_one({"id": plan_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Plano não encontrado.")
    new_limit = _requested_employee_limit(payload)
    if new_limit is not None:
        companies = await db.companies.find({"plan_id": plan_id}, {"id": 1}).to_list(1000)
        for company in companies:
            active_count = await db.employees.count_documents({"company_id": company["id"], "status": "ativo"})
            if active_count > new_limit:
                raise HTTPException(status_code=409, detail="O novo limite é menor que a equipe ativa de uma empresa vinculada.")
    features = list(dict.fromkeys(feature.strip() for feature in payload.features if feature.strip()))
    price, billing, on_request, maintenance_note = _plan_pricing(payload)
    changes = {
        "name": payload.name.strip(),
        "employee_limit": new_limit,
        "monthly_price": price,
        "features": features,
        "active": payload.active,
        "billing": billing,
        "price_on_request": on_request,
        "maintenance_note": maintenance_note,
        "updated_at": now_utc(),
    }
    await db.saas_plans.update_one({"id": plan_id}, {"$set": changes})
    companies = await db.companies.find({"plan_id": plan_id}, {"id": 1}).to_list(1000)
    for company in companies:
        await sync_company_metrics(company["id"])
    await write_audit(
        company_id=user.company_id,
        actor=AuditActor(id=user.id, name=user.name, role=user.role),
        action="PLANO_ATUALIZADO",
        resource="saas_plan",
        resource_id=plan_id,
        before={key: doc.get(key) for key in changes},
        after=changes,
        ip=client_ip(request),
    )
    return _plan_out({**doc, **changes})


@router.delete("/quote-requests/{quote_id}", status_code=204)
async def delete_quote_request(quote_id: str, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    doc = await db.saas_quote_requests.find_one({"id": quote_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
    await db.saas_quote_requests.delete_one({"id": quote_id})
    await write_audit(company_id=user.company_id, actor=AuditActor(id=user.id, name=user.name, role=user.role), action="ORCAMENTO_EXCLUIDO", resource="quote_request", resource_id=quote_id, ip=client_ip(request))
    return Response(status_code=204)

@router.patch("/quote-requests/{quote_id}")
async def update_quote_request(
    quote_id: str,
    payload: QuoteRequestUpdate,
    request: Request,
    user: UserContext = Depends(SUPER_ADMIN),
):
    doc = await db.saas_quote_requests.find_one({"id": quote_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
    await db.saas_quote_requests.update_one(
        {"id": quote_id},
        {"$set": {"status": payload.status, "updated_at": now_utc()}},
    )
    await write_audit(
        company_id=user.company_id,
        actor=AuditActor(id=user.id, name=user.name, role=user.role),
        action="ORCAMENTO_ATUALIZADO",
        resource="quote_request",
        resource_id=quote_id,
        before={"status": doc.get("status")},
        after={"status": payload.status},
        ip=client_ip(request),
    )
    return {"id": quote_id, "status": payload.status}