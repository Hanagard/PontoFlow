"""Tenant-scoped company profile settings for company administrators."""
import re
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from lib.audit import AuditActor, write_audit
from lib.db import db
from lib.security import UserContext, client_ip, require_roles
from lib.timeutil import now_utc

router = APIRouter(prefix="/company", tags=["company"])
COMPANY_ADMIN = require_roles("admin")


class CompanyProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    cnpj: str | None = Field(default=None, max_length=32)
    timezone: str | None = Field(default=None, min_length=1, max_length=80)


def _cnpj_digits(value: str | None) -> str | None:
    if value is None:
        return None
    digits = re.sub(r"\D", "", value)
    if not digits:
        return None
    if len(digits) != 14:
        raise HTTPException(status_code=422, detail="Informe um CNPJ com 14 dígitos.")
    return digits


async def _profile(company: dict) -> dict:
    company_id = company["id"]
    total = await db.employees.count_documents({"company_id": company_id})
    active = await db.employees.count_documents({"company_id": company_id, "status": "ativo"})
    plan_doc = None
    if company.get("plan_id"):
        plan_doc = await db.saas_plans.find_one({"id": company["plan_id"]})
    plan = None
    if plan_doc:
        plan = {
            "id": plan_doc["id"],
            "name": plan_doc.get("name", ""),
            "min_employees": plan_doc.get("min_employees", 0),
            "max_employees": plan_doc.get("max_employees"),
            "monthly_price": float(plan_doc.get("monthly_price", 0)),
        }
    return {
        "id": company["id"],
        "name": company.get("name", ""),
        "cnpj": company.get("cnpj"),
        "timezone": company.get("timezone", "America/Belem"),
        "status": company.get("status", "ativa"),
        "created_at": company.get("created_at"),
        "employee_count": total,
        "active_employee_count": active,
        "plan": plan,
    }


@router.get("/me")
async def get_my_company(user: UserContext = Depends(COMPANY_ADMIN)):
    company = await db.companies.find_one({"id": user.company_id})
    if not company:
        raise HTTPException(status_code=404, detail="Empresa não encontrada.")
    return await _profile(company)


@router.patch("/me")
async def update_my_company(
    payload: CompanyProfileUpdate,
    request: Request,
    user: UserContext = Depends(COMPANY_ADMIN),
):
    company = await db.companies.find_one({"id": user.company_id})
    if not company:
        raise HTTPException(status_code=404, detail="Empresa não encontrada.")

    changes = payload.model_dump(exclude_unset=True)
    if "name" in changes:
        changes["name"] = (changes["name"] or "").strip()
        if len(changes["name"]) < 2:
            raise HTTPException(status_code=422, detail="O nome da empresa precisa ter ao menos 2 caracteres.")
    if "cnpj" in changes:
        changes["cnpj"] = _cnpj_digits(changes["cnpj"])
    if "timezone" in changes:
        zone_name = (changes["timezone"] or "").strip()
        try:
            ZoneInfo(zone_name)
        except (ZoneInfoNotFoundError, ValueError):
            raise HTTPException(status_code=422, detail="Informe um fuso horário IANA válido.")
        changes["timezone"] = zone_name
    if not changes:
        return await _profile(company)

    before = {key: company.get(key) for key in changes}
    changes["updated_at"] = now_utc()
    await db.companies.update_one({"id": user.company_id}, {"$set": changes})
    await write_audit(
        company_id=user.company_id,
        actor=AuditActor(id=user.id, name=user.name, role=user.role),
        action="EMPRESA_ATUALIZADA",
        resource="company",
        resource_id=user.company_id,
        before=before,
        after=changes,
        ip=client_ip(request),
        user_agent=request.headers.get("user-agent"),
    )
    return await _profile({**company, **changes})
