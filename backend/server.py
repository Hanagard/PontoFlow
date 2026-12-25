import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, APIRouter, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List
import uuid
from datetime import datetime

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from lib.db import client, db, ensure_indexes
from routers.auth import router as auth_router
from routers.users import router as users_router
from routers.employees import router as employees_router
from routers.schedules import router as schedules_router
from routers.records import router as records_router
from routers.timesheet import router as timesheet_router
from routers.adjustments import router as adjustments_router
from routers.dashboard import router as dashboard_router
from routers.calendar import router as calendar_router
from routers.hoursbank import router as hoursbank_router
from routers.alerts import router as alerts_router
from routers.saas import router as saas_router
from routers.equipe import router as equipe_router
from lib.security import SESSION_COOKIE, _secret, ALGORITHM, is_platform_role
import jwt

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.index_task = asyncio.create_task(ensure_indexes())
    yield
    client.close()

app = FastAPI(lifespan=lifespan)
api_router = APIRouter(prefix="/api")

class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(**input.model_dump())
    await db.status_checks.insert_one(status_obj.model_dump())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    docs = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**doc) for doc in docs]

for feature_router in (
    auth_router, users_router, employees_router, schedules_router, records_router,
    timesheet_router, adjustments_router, dashboard_router, calendar_router,
    hoursbank_router, alerts_router, saas_router, equipe_router,
):
    api_router.include_router(feature_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[o.strip() for o in os.environ.get('CORS_ORIGINS', 'http://localhost:3000').split(',') if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Erro interno. Tente novamente em instantes."})

@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(self)"
    if os.environ.get("APP_ENV", "development").strip().lower() == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    # Session and personal data responses must never be cached by browsers or proxies.
    if request.url.path.startswith(("/api/auth", "/api/timesheet", "/api/reports")):
        response.headers["Cache-Control"] = "no-store"
    return response

@app.middleware("http")
async def restrict_platform_roles(request: Request, call_next):
    """Bloqueia dados de clientes para a equipe interna (administrativo/comercial)."""
    path = request.url.path
    if path.startswith("/api") and not path.startswith("/api/auth"):
        token = request.cookies.get(SESSION_COOKIE)
        if token:
            try:
                payload = jwt.decode(token, _secret(), algorithms=[ALGORITHM])
                user = await db.users.find_one({"id": payload.get("sub")}, {"role": 1})
                if user and is_platform_role(user.get("role")):
                    return JSONResponse(status_code=403, content={"detail": "Você não tem permissão para esta ação."})
            except jwt.PyJWTError:
                pass
    return await call_next(request)


app.include_router(api_router)
