import hashlib
import hmac

# Simple hash-based auth for seed users. In production, use proper password hashing.
def _hash_pw(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_pw(password: str, hashed: str) -> bool:
    return hmac.compare_digest(_hash_pw(password), hashed)


USERS = {
    "coordenacao": {"password": _hash_pw("allos2026"), "role": "coordenacao"},
    "decano": {"password": _hash_pw("allos2026"), "role": "decano"},
    "admin": {"password": _hash_pw("allos2026"), "role": "admin"},
}


def authenticate(username: str, password: str) -> dict | None:
    user = USERS.get(username)
    if user is None:
        return None
    if not _verify_pw(password, user["password"]):
        return None
    return {"username": username, "role": user["role"]}
