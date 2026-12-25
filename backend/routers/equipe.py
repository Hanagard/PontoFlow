"""Equipe interna do Ponto Flow — contas administrativo/comercial (apenas super_admin).

Contas da equipe ficam na empresa do super_admin que as criou. Elas não acessam dados de
clientes: o middleware em server.py bloqueia /api/* (fora de /api/auth) para esses papéis.
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field

from lib.audit import AuditActor, write_audit
from lib.db import db
from lib.security import UserContext, client_ip, hash_password, password_problem, require_roles
from lib.timeutil import now_utc

router = APIRouter(prefix="/equipe", tags=["equipe"])
SUPER_ADMIN = require_roles("super_admin")
TEAM_ROLES = ("administrativo", "comercial")


class TeamUserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    role: str = Field(pattern="^(administrativo|comercial)$")


class TeamUserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=8, max_length=72)
    role: str | None = Field(default=None, pattern="^(administrativo|comercial)$")
    status: str | None = Field(default=None, pattern="^(ativo|inativo)$")


def _out(doc: dict) -> dict:
    return {
        "id": doc["id"],
        "name": doc["name"],
        "email": doc["email"],
        "role": doc["role"],
        "status": doc.get("status", "ativo"),
        "created_at": doc.get("created_at"),
    }


@router.get("/users")
async def list_team(user: UserContext = Depends(SUPER_ADMIN)):
    docs = await db.users.find(
        {"company_id": user.company_id, "role": {"$in": list(TEAM_ROLES)}}
    ).sort("name", 1).to_list(300)
    return [_out(d) for d in docs]


@router.post("/users", status_code=201)
async def create_team_user(payload: TeamUserCreate, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    email = payload.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Este e-mail já está cadastrado.")
    problem = password_problem(payload.password)
    if problem:
        raise HTTPException(status_code=400, detail=problem)
    doc = {
        "id": uuid.uuid4().hex,
        "company_id": user.company_id,
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "employee_id": None,
        "status": "ativo",
        "created_at": now_utc(),
    }
    await db.users.insert_one(dict(doc))
    await write_audit(
        company_id=user.company_id,
        actor=AuditActor(id=user.id, name=user.name, role=user.role),
        action="EQUIPE_USUARIO_CRIADO",
        resource="user",
        resource_id=doc["id"],
        after={"name": doc["name"], "email": email, "role": payload.role},
        ip=client_ip(request),
    )
    return _out(doc)


@router.patch("/users/{user_id}")
async def update_team_user(user_id: str, payload: TeamUserUpdate, request: Request, user: UserContext = Depends(SUPER_ADMIN)):
    doc = await db.users.find_one({"id": user_id, "company_id": user.company_id, "role": {"$in": list(TEAM_ROLES)}})
    if not doc:
        raise HTTPException(status_code=404, detail="Usuário da equipe não encontrado.")
    changes: dict = {}
    data = payload.model_dump(exclude_unset=True)
    if data.get("name") is not None:
        changes["name"] = data["name"].strip()
    if data.get("email") is not None:
        email = data["email"].lower().strip()
        if email != doc["email"] and await db.users.find_one({"email": email}):
            raise HTTPException(status_code=409, detail="Este e-mail já está cadastrado.")
        changes["email"] = email
    if data.get("role") is not None:
        changes["role"] = data["role"]
    if data.get("status") is not None:
        changes["status"] = data["status"]
    if data.get("password") is not None:
        problem = password_problem(data["password"])
        if problem:
            raise HTTPException(status_code=400, detail=problem)
        changes["password_hash"] = hash_password(data["password"])
        changes["password_changed_at"] = now_utc()
    if not changes:
        return _out(doc)
    changes["updated_at"] = now_utc()
    await db.users.update_one({"id": user_id, "company_id": user.company_id}, {"$set": changes})
    before = {k: doc.get(k) for k in ("name", "email", "role", "status") if k in changes}
    after = {k: changes[k] for k in ("name", "email", "role", "status") if k in changes}
    if "password_hash" in changes:
        after["senha_alterada"] = True
    await write_audit(
        company_id=user.company_id,
        actor=AuditActor(id=user.id, name=user.name, role=user.role),
        action="EQUIPE_USUARIO_ATUALIZADO",
        resource="user",
        resource_id=user_id,
        before=before,
        after=after,
        ip=client_ip(request),
    )
    return _out({**doc, **changes})
