"""Tenant-scoped company profile settings for company administrators."""
import re
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from lib.audit import AuditActor, write_audit
from lib.company_levels import sync_company_metrics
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
    metrics = await sync_company_metrics(company_id)
    plan_doc = await db.saas_plans.find_one({"id": company["plan_id"]}) if company.get("plan_id") else None
    plan = None
    if plan_doc:
        plan = {
            "name": plan_doc.get("name", ""),
            "monthly_price": float(plan_doc.get("monthly_price", 0)),
            "employee_limit": metrics["employee_limit"],
            "features": plan_doc.get("features") or [],
        }
    level = metrics["company_level_details"]
    return {
        "id": company["id"],
        "company_id": company["id"],
        "name": company.get("name", ""),
        "company_name": company.get("name", ""),
        "cnpj": company.get("cnpj"),
        "timezone": company.get("timezone", "America/Belem"),
        "status": company.get("status", "ativa"),
        "company_status": company.get("status", "ativa"),
        "created_at": company.get("created_at"),
        "employee_count": metrics["employee_count"],
        "active_employee_count": metrics["active_employee_count"],
        "company_level": metrics["company_level"],
        "company_level_key": metrics["company_level_key"],
        "company_level_min_employees": level["min_employees"],
        "company_level_max_employees": level["max_employees"],
        "company_level_description": level["description"],
        "employee_limit": metrics["employee_limit"],
        "subscription_plan": metrics["subscription_plan"],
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
