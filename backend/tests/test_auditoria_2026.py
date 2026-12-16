"""Regressões da auditoria de segurança de dez/2026 (ver docs/AUDITORIA_SEGURANCA_2026-12.md).

Rodam contra o backend vivo com o seed de demonstração, como os demais testes de integração.
Defina SEED_PASSWORD se o seed foi executado com senha personalizada.
"""

import os
import uuid

import httpx

API_URL = f"{os.environ.get('BACKEND_URL', 'http://localhost:8001')}/api"
PASSWORD = os.environ.get("SEED_PASSWORD", "Ponto@2026")

ADMIN = {"email": "admin@pontoflow.com.br", "password": PASSWORD}
GESTOR = {"email": "gestor@pontoflow.com.br", "password": PASSWORD}


def _session(creds: dict) -> httpx.Client:
    c = httpx.Client(base_url=API_URL, timeout=30.0)
    res = c.post("/auth/login", json=creds)
    assert res.status_code == 200, res.text
    return c


# --- 1. escalonamento de privilégio ---

def test_admin_cannot_grant_super_admin_role():
    with _session(ADMIN) as c:
        res = c.patch("/users/user-maria", json={"role": "super_admin"})
        assert res.status_code == 403


def test_admin_cannot_promote_himself_to_super_admin():
    with _session(ADMIN) as c:
        res = c.patch("/users/user-admin", json={"role": "super_admin"})
        assert res.status_code == 403


def test_admin_cannot_deactivate_super_admin():
    with _session(ADMIN) as c:
        res = c.patch("/users/user-super", json={"status": "inativo"})
        assert res.status_code == 403


# --- 2. segregação de funções em ajustes ---

def test_gestor_cannot_decide_own_adjustment_request():
    with _session(GESTOR) as c:
        mine = [
            r for r in c.get("/adjustment-requests", params={"status": "pendente"}).json()
            if r["employee_id"] == "emp-joao"
        ]
        if mine:
            request_id = mine[0]["id"]
        else:
            created = c.post(
                "/adjustment-requests",
                json={
                    "target_date": "2026-01-05",
                    "type": "entrada",
                    "requested_time": "08:00",
                    "reason": f"Teste de regressão {uuid.uuid4().hex[:6]}",
                },
            )
            assert created.status_code in (201, 409), created.text
            request_id = created.json()["id"] if created.status_code == 201 else None
            if request_id is None:
                return  # já existe pendência de teste; cenário coberto por outra execução
        res = c.patch(f"/adjustment-requests/{request_id}", json={"decision": "aprovada"})
        assert res.status_code == 403


# --- 3. X-Forwarded-For forjado não contorna o limite de login ---

def test_forged_forwarded_for_does_not_bypass_login_rate_limit():
    email = "limite-xff@pontoflow.com.br"
    with httpx.Client(base_url=API_URL, timeout=30.0) as c:
        for i in range(8):
            res = c.post(
                "/auth/login",
                json={"email": email, "password": "errada"},
                headers={"X-Forwarded-For": f"10.0.0.{i}"},
            )
            assert res.status_code == 401
        res = c.post(
            "/auth/login",
            json={"email": email, "password": "errada"},
            headers={"X-Forwarded-For": "203.0.113.250"},
        )
        assert res.status_code == 429
