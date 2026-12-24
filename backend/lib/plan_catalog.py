"""Guarantees the commercial plan catalog sold on the site exists in the database.

On startup:
- Already applied and at least one plan exists: do nothing.
- No plans at all: create the four catalog plans.
- Plans exist but the migration never ran: replace legacy plans with the catalog.

A marker in system_state records the migration, so plans edited later in the SaaS
panel are never overwritten.
"""
import logging
import uuid

from lib.audit import write_audit
from lib.company_levels import sync_company_metrics
from lib.db import db
from lib.timeutil import now_utc

logger = logging.getLogger(__name__)

SYNC_MARKER_ID = "plans_catalog_v1"
PLATFORM_COMPANY_ID = "pontoflow-platform"

# Tabela comercial do site: até N funcionários ativos, mensalidade em reais.
PLAN_CATALOG = (
    {"name": "Economy MEI", "employee_limit": 5, "monthly_price": 100.00},
    {"name": "Essencial", "employee_limit": 10, "monthly_price": 149.90},
    {"name": "Profissional", "employee_limit": 30, "monthly_price": 229.90},
    {"name": "Empresarial", "employee_limit": 50, "monthly_price": 349.90},
)


def _norm(name: str) -> str:
    return " ".join((name or "").split()).casefold()


def _pick_plan(active_count: int, catalog_plans: list[dict]) -> dict | None:
    """Smallest catalog plan that fits the active team; None when no plan fits."""
    for plan in sorted(catalog_plans, key=lambda item: item["employee_limit"]):
        if active_count <= plan["employee_limit"]:
            return plan
    return None


async def _audit_plan(action: str, doc: dict, before: dict | None = None, after: dict | None = None) -> None:
    await write_audit(
        company_id=PLATFORM_COMPANY_ID,
        actor=None,
        action=action,
        resource="saas_plan",
        resource_id=doc.get("id"),
        before=before,
        after=after,
    )


async def _create_catalog_plan(item: dict, now) -> dict:
    plan = {
        "id": uuid.uuid4().hex,
        "name": item["name"],
        "employee_limit": item["employee_limit"],
        "monthly_price": item["monthly_price"],
        "features": [],
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    await db.saas_plans.insert_one(dict(plan))
    await _audit_plan(
        "PLANO_CRIADO",
        plan,
        after={"name": plan["name"], "employee_limit": plan["employee_limit"], "monthly_price": str(plan["monthly_price"])},
    )
    return plan


async def _mark_applied(now, created: list[str], updated: list[str], removed: list[str]) -> None:
    await db.system_state.update_one(
        {"_id": SYNC_MARKER_ID},
        {"$set": {"status": "applied", "applied_at": now, "created": created, "updated": updated, "removed": removed}},
        upsert=True,
    )
    print(f"plan catalog applied: created={created} updated={updated} removed={removed}", flush=True)


async def sync_plan_catalog_once() -> None:
    marker = await db.system_state.find_one({"_id": SYNC_MARKER_ID})
    existing = await db.saas_plans.find({}).to_list(1000)
    now = now_utc()
    if marker and existing:
        return

    if not existing:
        created = []
        for item in PLAN_CATALOG:
            await _create_catalog_plan(item, now)
            created.append(item["name"])
        await _mark_applied(now, created, [], [])
        return

    by_name: dict[str, list[dict]] = {}
    for doc in existing:
        by_name.setdefault(_norm(doc.get("name", "")), []).append(doc)

    catalog_plans: list[dict] = []
    kept_ids: set[str] = set()
    removed: list[dict] = []
    created_names: list[str] = []
    updated_names: list[str] = []

    for item in PLAN_CATALOG:
        matches = by_name.get(_norm(item["name"]), [])
        if matches:
            doc = matches[0]
            changes = {
                "name": item["name"],
                "employee_limit": item["employee_limit"],
                "monthly_price": item["monthly_price"],
                "active": True,
                "updated_at": now,
            }
            await db.saas_plans.update_one(
                {"id": doc["id"]},
                {"$set": changes, "$unset": {"min_employees": "", "max_employees": ""}},
            )
            plan = {**doc, **changes}
            await _audit_plan(
                "PLANO_ATUALIZADO",
                plan,
                before={key: doc.get(key) for key in ("name", "employee_limit", "monthly_price", "active")},
                after={"name": plan["name"], "employee_limit": plan["employee_limit"], "monthly_price": str(plan["monthly_price"]), "active": True},
            )
            updated_names.append(item["name"])
            for extra in matches[1:]:
                removed.append(extra)
        else:
            plan = await _create_catalog_plan(item, now)
            created_names.append(item["name"])
        kept_ids.add(plan["id"])
        catalog_plans.append(plan)

    legacy = [doc for doc in existing if doc["id"] not in kept_ids and all(doc["id"] != extra["id"] for extra in removed)]
    removed.extend(legacy)
    removed_ids = {doc["id"] for doc in removed}
    removed_names: list[str] = []
    for doc in removed:
        await db.saas_plans.delete_one({"id": doc["id"]})
        removed_names.append(doc.get("name", ""))
        await _audit_plan(
            "PLANO_EXCLUIDO",
            doc,
            before={
                "name": doc.get("name", ""),
                "employee_limit": doc.get("employee_limit", doc.get("max_employees")),
                "monthly_price": str(doc.get("monthly_price", "")),
            },
        )

    if removed_ids:
        companies = await db.companies.find({"plan_id": {"$in": list(removed_ids)}}).to_list(1000)
        for company in companies:
            active = await db.employees.count_documents({"company_id": company["id"], "status": "ativo"})
            target = _pick_plan(active, catalog_plans)
            new_plan_id = target["id"] if target else None
            await db.companies.update_one({"id": company["id"]}, {"$set": {"plan_id": new_plan_id, "updated_at": now}})
            await sync_company_metrics(company["id"])
            await write_audit(
                company_id=company["id"],
                actor=None,
                action="EMPRESA_ATUALIZADA",
                resource="company",
                resource_id=company["id"],
                before={"plan_id": company.get("plan_id")},
                after={"plan_id": new_plan_id, "motivo": "substituição da tabela de planos"},
            )

    await _mark_applied(now, created_names, updated_names, removed_names)
