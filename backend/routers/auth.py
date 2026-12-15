"""Authentication routes. Public registration is intentionally disabled.

New tenant accounts must be provisioned through an authenticated, server-controlled
sales/onboarding workflow. This prevents anonymous visitors from creating admin tenants.
"""
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field

from lib.audit import AuditActor, write_audit
from lib.db import db
from lib.security import (
    SESSION_COOKIE,
    UserContext,
    client_ip,
    create_session_token,
    get_current_user,
    session_cookie_kwargs,
    verify_password,
)
from lib.timeutil import now_utc

router = APIRouter(prefix="/auth", tags=["auth"])

MAX_ATTEMPTS = 8
WINDOW_SECONDS = 300
_attempts: dict[str, list[float]] = defaultdict(list)


def _rate_limited(key: str) -> bool:
    now = now_utc().timestamp()
    recent = [t for t in _attempts[key] if now - t < WINDOW_SECONDS]
    _attempts[key] = recent
    return len(recent) >= MAX_ATTEMPTS


def _record_attempt(key: str) -> None:
    _attempts[key].append(now_utc().timestamp())


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class MeOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    company_id: str
    company_name: str
    timezone: str
    employee_id: str | None = None


@router.post("/login", response_model=MeOut)
async def login(payload: LoginIn, request: Request, response: Response):
    email = payload.email.lower().strip()
    key = f"{email}|{client_ip(request)}"
    if _rate_limited(key):
        raise HTTPException(status_code=429, detail="Muitas tentativas. Aguarde alguns minutos e tente novamente.")

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        _record_attempt(key)
        if user:
            await write_audit(
                company_id=user["company_id"], actor=None, action="LOGIN_FALHA",
                resource="user", resource_id=user["id"], ip=client_ip(request),
                user_agent=request.headers.get("user-agent"),
            )
        raise HTTPException(status_code=401, detail="E-mail ou senha inválidos.")
    if user.get("status") != "ativo":
        raise HTTPException(status_code=403, detail="Usuário inativo. Procure o administrador.")

    _attempts.pop(key, None)
    response.set_cookie(value=create_session_token(user["id"]), **session_cookie_kwargs())
    company = await db.companies.find_one({"id": user["company_id"]}) or {}
    await write_audit(
        company_id=user["company_id"],
        actor=AuditActor(id=user["id"], name=user["name"], role=user["role"]),
        action="LOGIN", resource="user", resource_id=user["id"],
        ip=client_ip(request), user_agent=request.headers.get("user-agent"),
    )
    return MeOut(
        id=user["id"], name=user["name"], email=user["email"], role=user["role"],
        company_id=user["company_id"], company_name=company.get("name", ""),
        timezone=company.get("timezone", "America/Belem"),
        employee_id=user.get("employee_id"),
    )


@router.post("/signup", status_code=403)
async def signup_disabled():
    """Public signup is disabled; tenant/admin provisioning is server-controlled."""
    raise HTTPException(
        status_code=403,
        detail="Cadastro público desativado. Solicite a criação da conta ao suporte PontoFlow.",
    )


@router.get("/me", response_model=MeOut)
async def me(user: UserContext = Depends(get_current_user)):
    company = await db.companies.find_one({"id": user.company_id}) or {}
    return MeOut(
        id=user.id, name=user.name, email=user.email, role=user.role,
        company_id=user.company_id, company_name=company.get("name", ""),
        timezone=company.get("timezone", "America/Belem"),
        employee_id=user.employee_id,
    )


@router.post("/logout")
async def logout(request: Request, response: Response):
    token_user = None
    try:
        token_user = await get_current_user(request)
    except HTTPException:
        pass
    response.delete_cookie(SESSION_COOKIE, path="/")
    if token_user:
        await write_audit(
            company_id=token_user.company_id,
            actor=AuditActor(id=token_user.id, name=token_user.name, role=token_user.role),
            action="LOGOUT", resource="user", resource_id=token_user.id,
            ip=client_ip(request),
        )
    return {"ok": True}
