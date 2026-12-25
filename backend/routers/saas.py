"""SaaS administration endpoints. Every route is restricted to super_admin."""
import re
import uuid
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field

from lib.db import db
from lib.audit import AuditActor, write_audit
from models.companies import CompanyCreate
from lib.security import UserContext, client_ip, require_roles
from lib.timeutil import now_utc, valid_timezone

router = APIRouter(prefix="/saas", tags=["saas"])
SUPER_ADMIN = require_roles("super_admin")


class CompanyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    cnpj: str | None = Field(default=None, max_length=32)
    timezone: str | None = Field(default=None, max_length=80)
    status: str | None = Field(default=None, pattern="^(ativa|inativa)$")
    plan_id: str | None = None


class PlanIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    min_employees: int = Field(ge=0)
    max_employees: int | None = Field(default=None, ge=0)
    monthly_price: Decimal = Field(ge=0, le=1000000, max_digits=10, decimal_places=2)
    active: bool = True
    billing: str = Field(default="mensal", pattern="^(mensal|vitalicio)$")
    price_on_request: bool = False
    maintenance_note: str | None = Field(default=None, max_length=300)


def _company_out(doc: dict, employees: int, active: int, admins: list[dict]) -> dict:
    return {
        "id": doc["id"], "name": doc.get("name", ""), "cnpj": doc.get("cnpj"),
        "timezone": doc.get("timezone", "America/Belem"), "status": doc.get("status", "ativa"),
        "created_at": doc.get("created_at"), "employee_count": employees,
        "active_employee_count": active, "plan_id": doc.get("plan_id"),
        "admin_name": admins[0].get("name") if admins else None,
        "admin_email": admins[0].get("email") if admins else None,
    }


@router.get("/overview")
async def overview(user: UserContext = Depends(SUPER_ADMIN)):
    companies = await db.companies.count_documents({})
    employees = await db.employees.count_documents({})
    active_employees = await db.employees.count_documents({"status": "ativo"})
    active_companies = await db.companies.count_documents({"status": "ativa"})
    plans = await db.saas_plans.count_documents({})
    return {
        "companies": companies, "active_companies": active_companies,
        "employees": employees, "active_employees": active_employees, "plans": plans,
    }


@router.get("/companies")
async def list_companies(q: str | None = None, user: UserContext = Depends(SUPER_ADMIN)):
    query: dict = {}
    if q and q.strip():
        safe = re.escape(q.strip()[:100])
        query["$or"] = [
            {"name": {"$regex": safe, "$options": "i"}},
            {"cnpj": {"$regex": safe, "$options": "i"}},
        ]
    docs = await db.companies.find(query).sort("created_at", -1).to_list(1000)
    result = []
    for doc in docs:
        count = await db.employees.count_documents({"company_id": doc["id"]})
        active = await db.employees.count_documents({"company_id": doc["id"], "status": "ativo"})
        admins = await db.users.find({"company_id": doc["id"], "role": "admin"}).sort("created_at", 1).to_list(1)
        result.append(_company_out(doc, count, active, admins))
    return result


@router.post("/companies", status_code=201)
async def create_company(payload: CompanyCreate, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    if not valid_timezone(payload.timezone):
        raise HTTPException(status_code=400, detail="Fuso horário inválido.")
    doc = {
        "id": uuid.uuid4().hex, "name": payload.name.strip(), "cnpj": payload.cnpj or None,
        "timezone": payload.timezone, "status": "ativa", "created_at": now_utc(),
    }
    await db.companies.insert_one(dict(doc))
    await write_audit(company_id=doc["id"], actor=AuditActor(id=user.id, name=user.name, role=user.role), action="EMPRESA_CRIADA_SAAS", resource="company", resource_id=doc["id"], after={"name": doc["name"]}, ip=client_ip(request))
    return _company_out(doc, 0, 0, [])


@router.patch("/companies/{company_id}")
async def update_company(company_id: str, payload: CompanyUpdate, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    doc = await db.companies.find_one({"id": company_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Empresa não encontrada.")
    changes = payload.model_dump(exclude_unset=True)
    if "timezone" in changes and changes["timezone"] is not None and not valid_timezone(changes["timezone"]):
        raise HTTPException(status_code=400, detail="Fuso horário inválido.")
    plan_id = changes.get("plan_id")
    if "plan_id" in changes and not plan_id:
        changes["plan_id"] = None
    if plan_id and not await db.saas_plans.find_one({"id": plan_id}):
        raise HTTPException(status_code=400, detail="Plano não encontrado.")
    changes["updated_at"] = now_utc()
    await db.companies.update_one({"id": company_id}, {"$set": changes})
    await write_audit(company_id=company_id, actor=AuditActor(id=user.id, name=user.name, role=user.role), action="EMPRESA_ATUALIZADA_SAAS", resource="company", resource_id=company_id, before={k: doc.get(k) for k in changes}, after=changes, ip=client_ip(request))
    updated = {**doc, **changes}
    count = await db.employees.count_documents({"company_id": company_id})
    active = await db.employees.count_documents({"company_id": company_id, "status": "ativo"})
    admins = await db.users.find({"company_id": company_id, "role": "admin"}).sort("created_at", 1).to_list(1)
    return _company_out(updated, count, active, admins)


@router.get("/employees")
async def list_employees(q: str | None = None, company_id: str | None = None, user: UserContext = Depends(SUPER_ADMIN)):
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
    company_ids = list({d["company_id"] for d in docs})
    company_docs = await db.companies.find({}).to_list(1000)
    company_names = {c["id"]: c.get("name", "") for c in company_docs}
    return [{
        "id": d["id"], "company_id": d["company_id"], "company_name": company_names.get(d["company_id"], ""),
        "name": d.get("name", ""), "cpf_masked": _mask_cpf(d.get("cpf", "")),
        "matricula": d.get("matricula", ""), "email": d.get("email"), "cargo": d.get("cargo"),
        "department": d.get("department"), "status": d.get("status", "ativo"),
        "created_at": d.get("created_at"),
    } for d in docs]


def _mask_cpf(cpf: str) -> str:
    digits = "".join(c for c in cpf if c.isdigit())
    return f"***.***.{digits[6:9]}-**" if len(digits) == 11 else "***"


@router.get("/plans")
async def list_plans(user: UserContext = Depends(SUPER_ADMIN)):
    plans = await db.saas_plans.find({}, {"_id": 0}).to_list(500)
    for p in plans:
        p["monthly_price"] = float(p.get("monthly_price") or 0)
        p.setdefault("billing", "mensal")
        p.setdefault("price_on_request", False)
        p.setdefault("maintenance_note", None)
    plans.sort(key=lambda p: (p.get("billing", "mensal") == "vitalicio", p.get("min_employees", 0), p.get("name", "")))
    return plans


def _plan_changes(payload: PlanIn) -> dict:
    changes = payload.model_dump()
    changes["monthly_price"] = float(changes["monthly_price"])
    if changes["price_on_request"]:
        changes["monthly_price"] = 0.0
    note = (changes.get("maintenance_note") or "").strip()
    changes["maintenance_note"] = note or None
    return changes


@router.post("/plans", status_code=201)
async def create_plan(payload: PlanIn, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    if payload.max_employees is not None and payload.max_employees < payload.min_employees:
        raise HTTPException(status_code=400, detail="O limite final deve ser maior que o inicial.")
    doc = {"id": uuid.uuid4().hex, **_plan_changes(payload), "created_at": now_utc(), "updated_at": now_utc()}
    await db.saas_plans.insert_one(dict(doc))
    await write_audit(company_id=user.company_id, actor=AuditActor(id=user.id, name=user.name, role=user.role), action="PLANO_CRIADO", resource="saas_plan", resource_id=doc["id"], after={"name": doc["name"], "min_employees": doc["min_employees"], "max_employees": doc["max_employees"], "monthly_price": str(doc["monthly_price"]), "billing": doc["billing"], "price_on_request": doc["price_on_request"], "maintenance_note": doc["maintenance_note"]}, ip=client_ip(request))
    return doc


@router.patch("/plans/{plan_id}")
async def update_plan(plan_id: str, payload: PlanIn, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    if payload.max_employees is not None and payload.max_employees < payload.min_employees:
        raise HTTPException(status_code=400, detail="O limite final deve ser maior que o inicial.")
    doc = await db.saas_plans.find_one({"id": plan_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Plano não encontrado.")
    changes = _plan_changes(payload)
    changes["updated_at"] = now_utc()
    await db.saas_plans.update_one({"id": plan_id}, {"$set": changes})
    await write_audit(company_id=user.company_id, actor=AuditActor(id=user.id, name=user.name, role=user.role), action="PLANO_ATUALIZADO", resource="saas_plan", resource_id=plan_id, before={k: doc.get(k) for k in changes}, after={**changes, "monthly_price": str(changes["monthly_price"])}, ip=client_ip(request))
    return {**doc, **changes}
