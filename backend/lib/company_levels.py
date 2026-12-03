"""Business-size levels and tenant plan-capacity helpers."""
from lib.db import db
from lib.timeutil import now_utc

COMPANY_LEVELS = (
    {"key": "starter", "name": "Starter", "min_employees": 0, "max_employees": 5, "description": "Microempresas e operações iniciais."},
    {"key": "small", "name": "Small", "min_employees": 6, "max_employees": 10, "description": "Pequenos negócios em crescimento."},
    {"key": "basic", "name": "Basic", "min_employees": 11, "max_employees": 20, "description": "Pequenas empresas com equipes estruturadas."},
    {"key": "standard", "name": "Standard", "min_employees": 21, "max_employees": 35, "description": "Empresas com equipes operacionais maiores."},
    {"key": "professional", "name": "Professional", "min_employees": 36, "max_employees": 50, "description": "Empresas com departamentos e gestores."},
    {"key": "business", "name": "Business", "min_employees": 51, "max_employees": 75, "description": "Empresas de médio porte."},
    {"key": "corporate", "name": "Corporate", "min_employees": 76, "max_employees": 100, "description": "Empresas com operações mais complexas."},
    {"key": "enterprise", "name": "Enterprise", "min_employees": 101, "max_employees": None, "description": "Grandes empresas e operações corporativas."},
)


def company_level_for(active_employee_count: int) -> dict:
    count = max(0, int(active_employee_count))
    for level in COMPANY_LEVELS:
        if count >= level["min_employees"] and (level["max_employees"] is None or count <= level["max_employees"]):
            return dict(level)
    return dict(COMPANY_LEVELS[-1])


def employee_limit_for(plan: dict | None) -> int | None:
    if not plan:
        return None
    if "employee_limit" in plan:
        value = plan.get("employee_limit")
    else:
        # Legacy plans used max_employees as a cap. Keep them valid during migration.
        value = plan.get("max_employees")
    return int(value) if value is not None else None


async def sync_company_metrics(company_id: str) -> dict:
    """Recompute derived company size and plan metrics from tenant-scoped source data."""
    total = await db.employees.count_documents({"company_id": company_id})
    active = await db.employees.count_documents({"company_id": company_id, "status": "ativo"})
    company = await db.companies.find_one({"id": company_id}, {"plan_id": 1, "name": 1})
    plan = await db.saas_plans.find_one({"id": company.get("plan_id")}) if company and company.get("plan_id") else None
    level = company_level_for(active)
    metrics = {
        "employee_count": total,
        "active_employee_count": active,
        "company_level": level["name"],
        "company_level_key": level["key"],
        "employee_limit": employee_limit_for(plan),
        "subscription_plan": plan.get("name") if plan else None,
    }
    await db.companies.update_one(
        {"id": company_id},
        {"$set": {**metrics, "metrics_updated_at": now_utc()}},
    )
    return {**metrics, "company_level_details": level}

async def ensure_employee_capacity(company_id: str, additional_active: int = 1) -> None:
    company = await db.companies.find_one({"id": company_id}, {"plan_id": 1})
    if not company or not company.get("plan_id"):
        return
    plan = await db.saas_plans.find_one({"id": company["plan_id"]})
    limit = employee_limit_for(plan)
    if limit is None:
        return
    active = await db.employees.count_documents({"company_id": company_id, "status": "ativo"})
    if active + additional_active > limit:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=409,
            detail=f"O plano contratado permite até {limit} funcionários ativos. Faça upgrade para cadastrar mais.",
        )
