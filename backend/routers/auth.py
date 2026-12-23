"""Authentication routes with verified signup and one-time super admin bootstrap."""
import os, secrets, uuid
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, EmailStr, Field
from lib.audit import AuditActor, write_audit
from lib.db import db
from lib.email_verification import email_delivery_configured, send_verification_email
from lib.ratelimit import consume_rate_limit
from lib.security import (
    SESSION_COOKIE,
    UserContext,
    client_ip,
    create_session_token,
    get_current_user,
    hash_password,
    password_problem,
    session_cookie_kwargs,
    verify_password,
)
from lib.timeutil import now_utc, valid_timezone

router = APIRouter(prefix="/auth", tags=["auth"])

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

class SignupIn(BaseModel):
    company_name: str = Field(min_length=2, max_length=120)
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    timezone: str = "America/Belem"

class VerifyEmailIn(BaseModel):
    token: str = Field(min_length=32, max_length=128)

class ResendVerificationIn(BaseModel):
    email: EmailStr

class BootstrapAdminIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=12, max_length=72)
    bootstrap_token: str = Field(min_length=32, max_length=256)

def _ip(request: Request) -> str:
    return client_ip(request) or "unknown"

class ChangePasswordIn(BaseModel):
    current_password: str = Field(min_length=1, max_length=72)
    new_password: str = Field(min_length=8, max_length=72)


@router.post("/login", response_model=MeOut)
async def login(payload: LoginIn, request: Request, response: Response):
    email = str(payload.email).lower().strip()
    if await consume_rate_limit("login_ip", _ip(request), 30, 300) or await consume_rate_limit("login_email", email, 10, 300):
        raise HTTPException(status_code=429, detail="Muitas tentativas. Aguarde alguns minutos e tente novamente.")
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        if user:
            await write_audit(company_id=user["company_id"], actor=None, action="LOGIN_FALHA", resource="user", resource_id=user["id"], ip=_ip(request), user_agent=request.headers.get("user-agent"))
        raise HTTPException(status_code=401, detail="E-mail ou senha inválidos.")
    if user.get("status") != "ativo":
        raise HTTPException(status_code=403, detail="Confirme o e-mail ou procure o administrador.")
    company_status = await db.companies.find_one({"id": user["company_id"]}, {"status": 1})
    if user.get("role") != "super_admin" and company_status and company_status.get("status") == "inativa":
        raise HTTPException(status_code=403, detail="A empresa está inativa. Procure o suporte.")
    response.set_cookie(value=create_session_token(user["id"]), **session_cookie_kwargs())
    company = await db.companies.find_one({"id": user["company_id"]}) or {}
    await write_audit(company_id=user["company_id"], actor=AuditActor(id=user["id"], name=user["name"], role=user["role"]), action="LOGIN", resource="user", resource_id=user["id"], ip=_ip(request), user_agent=request.headers.get("user-agent"))
    return MeOut(id=user["id"], name=user["name"], email=user["email"], role=user["role"], company_id=user["company_id"], company_name=company.get("name", ""), timezone=company.get("timezone", "America/Belem"), employee_id=user.get("employee_id"))

@router.post("/signup", status_code=202)
async def signup(payload: SignupIn, request: Request):
    if not email_delivery_configured():
        raise HTTPException(status_code=503, detail="Cadastro temporariamente indisponível: verificação de e-mail não configurada.")
    if await consume_rate_limit("signup", _ip(request), 5, 3600):
        raise HTTPException(status_code=429, detail="Limite de cadastros atingido. Tente novamente mais tarde.")
    email = str(payload.email).lower().strip()
    if not valid_timezone(payload.timezone):
        raise HTTPException(status_code=400, detail="Fuso horário inválido.")
    problem = password_problem(payload.password)
    if problem:
        raise HTTPException(status_code=400, detail=problem)
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Este e-mail já está cadastrado.")
    company_id, user_id, token = uuid.uuid4().hex, uuid.uuid4().hex, secrets.token_urlsafe(32)
    created = now_utc()
    await db.companies.insert_one({"id": company_id, "name": payload.company_name.strip(), "cnpj": None, "timezone": payload.timezone, "status": "pendente_email", "employee_count": 0, "active_employee_count": 0, "company_level": "Starter", "company_level_key": "starter", "employee_limit": None, "subscription_plan": None, "signup_expires_at": created + timedelta(hours=24), "created_at": created})
    try:
        await db.users.insert_one({"id": user_id, "company_id": company_id, "name": payload.name.strip(), "email": email, "password_hash": hash_password(payload.password), "role": "admin", "employee_id": None, "status": "pendente_email", "verification_token": token, "verification_expires_at": created + timedelta(hours=24), "created_at": created})
        send_verification_email(email, token)
    except Exception:
        await db.users.delete_one({"id": user_id})
        await db.companies.delete_one({"id": company_id})
        raise HTTPException(status_code=503, detail="Não foi possível enviar a confirmação. Tente novamente mais tarde.")
    return {"status": "verification_required", "message": "Confira seu e-mail para ativar a conta."}

@router.post("/verify-email", response_model=MeOut)
async def verify_email(payload: VerifyEmailIn, response: Response):
    user = await db.users.find_one({"verification_token": payload.token, "status": "pendente_email", "verification_expires_at": {"$gt": now_utc()}})
    if not user:
        raise HTTPException(status_code=400, detail="Link inválido ou expirado.")
    await db.users.update_one({"id": user["id"]}, {"$set": {"status": "ativo", "email_verified_at": now_utc()}, "$unset": {"verification_token": "", "verification_expires_at": ""}})
    await db.companies.update_one(
        {"id": user["company_id"]},
        {"$set": {"status": "ativa"}, "$unset": {"signup_expires_at": ""}},
    )
    response.set_cookie(value=create_session_token(user["id"]), **session_cookie_kwargs())
    company = await db.companies.find_one({"id": user["company_id"]}) or {}
    await write_audit(company_id=user["company_id"], actor=AuditActor(id=user["id"], name=user["name"], role=user["role"]), action="EMAIL_CONFIRMADO", resource="user", resource_id=user["id"])
    return MeOut(id=user["id"], name=user["name"], email=user["email"], role=user["role"], company_id=user["company_id"], company_name=company.get("name", ""), timezone=company.get("timezone", "America/Belem"), employee_id=user.get("employee_id"))

@router.post("/resend-verification", status_code=202)
async def resend_verification(payload: ResendVerificationIn, request: Request):
    if await consume_rate_limit("resend", _ip(request), 5, 3600):
        raise HTTPException(status_code=429, detail="Tente novamente mais tarde.")
    email = str(payload.email).lower().strip()
    user = await db.users.find_one({"email": email, "status": "pendente_email"})
    # Keep response identical to avoid account enumeration.
    if user and email_delivery_configured():
        token = secrets.token_urlsafe(32)
        expires_at = now_utc() + timedelta(hours=24)
        await db.users.update_one({"id": user["id"]}, {"$set": {"verification_token": token, "verification_expires_at": expires_at}})
        await db.companies.update_one({"id": user["company_id"]}, {"$set": {"signup_expires_at": expires_at}})
        try: send_verification_email(email, token)
        except Exception: pass
    return {"status": "accepted", "message": "Se houver uma conta pendente, enviaremos a confirmação."}

@router.post("/bootstrap-super-admin", response_model=MeOut)
async def bootstrap_super_admin(payload: BootstrapAdminIn, response: Response):
    configured = os.environ.get("SUPER_ADMIN_BOOTSTRAP_TOKEN", "")
    if len(configured) < 32 or not secrets.compare_digest(payload.bootstrap_token, configured):
        raise HTTPException(status_code=403, detail="Token de inicialização inválido.")
    claimed = await db.system_state.find_one_and_update({"_id": "super_admin_bootstrap", "status": {"$ne": "complete"}}, {"$set": {"status": "claimed", "claimed_at": now_utc()}}, upsert=True, return_document=True)
    if not claimed or claimed.get("status") == "complete":
        raise HTTPException(status_code=409, detail="A inicialização do super admin já foi utilizada.")
    if await db.users.find_one({"role": "super_admin"}):
        await db.system_state.update_one({"_id": "super_admin_bootstrap"}, {"$set": {"status": "complete"}})
        raise HTTPException(status_code=409, detail="Já existe um super admin.")
    user_id, company_id = uuid.uuid4().hex, "pontoflow-platform"
    await db.companies.update_one({"id": company_id}, {"$setOnInsert": {"id": company_id, "name": "Ponto Flow", "timezone": "America/Belem", "status": "ativa", "employee_count": 0, "active_employee_count": 0, "company_level": "Starter", "company_level_key": "starter", "employee_limit": None, "subscription_plan": None, "created_at": now_utc()}}, upsert=True)
    email = str(payload.email).lower().strip()
    await db.users.insert_one({"id": user_id, "company_id": company_id, "name": payload.name.strip(), "email": email, "password_hash": hash_password(payload.password), "role": "super_admin", "employee_id": None, "status": "ativo", "created_at": now_utc()})
    await db.system_state.update_one({"_id": "super_admin_bootstrap"}, {"$set": {"status": "complete"}, "$unset": {"claimed_at": ""}})
    response.set_cookie(value=create_session_token(user_id), **session_cookie_kwargs())
    return MeOut(id=user_id, name=payload.name.strip(), email=email, role="super_admin", company_id=company_id, company_name="Ponto Flow", timezone="America/Belem")



@router.get("/me", response_model=MeOut)
async def me(user: UserContext = Depends(get_current_user)):
    company = await db.companies.find_one({"id": user.company_id}) or {}
    return MeOut(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        company_id=user.company_id,
        company_name=company.get("name", ""),
        timezone=company.get("timezone", "America/Belem"),
        employee_id=user.employee_id,
    )


@router.post("/change-password")
async def change_password(
    payload: ChangePasswordIn,
    request: Request,
    response: Response,
    user: UserContext = Depends(get_current_user),
):
    """Troca a senha do próprio usuário; exige a senha atual e renova a sessão."""
    doc = await db.users.find_one({"id": user.id, "company_id": user.company_id})
    if not doc or not verify_password(payload.current_password, doc["password_hash"]):
        raise HTTPException(status_code=400, detail="Senha atual incorreta.")
    if verify_password(payload.new_password, doc["password_hash"]):
        raise HTTPException(status_code=400, detail="A nova senha deve ser diferente da atual.")
    problem = password_problem(payload.new_password)
    if problem:
        raise HTTPException(status_code=400, detail=problem)
    await db.users.update_one(
        {"id": user.id, "company_id": user.company_id},
        {"$set": {"password_hash": hash_password(payload.new_password), "password_changed_at": now_utc()}},
    )
    await write_audit(
        company_id=user.company_id,
        actor=AuditActor(id=user.id, name=user.name, role=user.role),
        action="SENHA_ALTERADA",
        resource="user",
        resource_id=user.id,
        ip=client_ip(request),
        user_agent=request.headers.get("user-agent"),
    )
    response.set_cookie(value=create_session_token(user.id), **session_cookie_kwargs())
    return {"ok": True}


@router.post("/logout")
async def logout(request: Request, response: Response):
    token_user = None
    try:
        token_user = await get_current_user(request)
    except HTTPException:
        pass
    cookie = session_cookie_kwargs()
    response.delete_cookie(
        SESSION_COOKIE,
        path="/",
        secure=cookie["secure"],
        httponly=True,
        samesite=cookie["samesite"],
    )
    if token_user:
        await write_audit(
            company_id=token_user.company_id,
            actor=AuditActor(id=token_user.id, name=token_user.name, role=token_user.role),
            action="LOGOUT",
            resource="user",
            resource_id=token_user.id,
            ip=client_ip(request),
        )
    return {"ok": True}
