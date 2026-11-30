"""MongoDB-backed fixed-window rate limiting for public/auth endpoints."""
import hashlib, hmac, os, time
from lib.db import db

async def consume_rate_limit(scope: str, identity: str, limit: int, window_seconds: int) -> bool:
    secret = os.environ.get("SESSION_SECRET", "dev-rate-limit")
    digest = hmac.new(secret.encode(), f"{scope}:{identity}".encode(), hashlib.sha256).hexdigest()
    now = int(time.time())
    bucket = now // window_seconds
    key = f"{scope}:{digest}:{bucket}"
    try:
        result = await db.rate_limits.update_one(
            {"_id": key},
            {"$inc": {"count": 1}, "$setOnInsert": {"expires_at": now + window_seconds * 2}},
            upsert=True,
        )
        doc = await db.rate_limits.find_one({"_id": key}, {"count": 1})
        return bool(doc and doc.get("count", 0) > limit)
    except Exception:
        # Fail closed if rate limiting storage fails.
        return True
