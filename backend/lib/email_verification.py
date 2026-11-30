"""Email verification delivery using configured SMTP; secrets stay in environment."""
import os, smtplib
from email.message import EmailMessage

def email_delivery_configured() -> bool:
    return all(os.environ.get(k) for k in ("SMTP_HOST", "SMTP_FROM", "PUBLIC_APP_URL"))

def send_verification_email(to_email: str, token: str) -> None:
    if not email_delivery_configured():
        raise RuntimeError("SMTP não configurado.")
    msg=EmailMessage()
    msg["Subject"]="Confirme seu e-mail — Ponto Flow"
    msg["From"]=os.environ["SMTP_FROM"]; msg["To"]=to_email
    link=os.environ["PUBLIC_APP_URL"].rstrip("/") + "/verificar-email#token=" + token
    msg.set_content(f"Confirme seu e-mail do Ponto Flow acessando: {link}\n\nO link expira em 24 horas.")
    with smtplib.SMTP(os.environ["SMTP_HOST"], int(os.environ.get("SMTP_PORT","587")), timeout=15) as smtp:
        smtp.starttls()
        if os.environ.get("SMTP_USERNAME"):
            smtp.login(os.environ["SMTP_USERNAME"], os.environ.get("SMTP_PASSWORD",""))
        smtp.send_message(msg)
