import base64
import hashlib
import hmac
from sqlalchemy import select, exists
from sqlalchemy.ext.asyncio import AsyncSession


# Simple hash-based auth for seed users.
def _hash_pw(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_pw(password: str, hashed: str) -> bool:
    return hmac.compare_digest(_hash_pw(password), hashed)


def _verify_django_password(password: str, encoded: str) -> bool:
    """Verify a password against a Django PBKDF2-SHA256 hash.
    Format: pbkdf2_sha256$<iterations>$<salt>$<hash>"""
    try:
        algo, iterations, salt, hash_b64 = encoded.split("$")
        if algo != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), salt.encode(), int(iterations)
        )
        return hmac.compare_digest(base64.b64encode(dk).decode(), hash_b64)
    except (ValueError, TypeError):
        return False


USERS = {
    "coordenacao": {"password": _hash_pw("allos2026"), "role": "coordenacao"},
    "admin": {"password": _hash_pw("allos2026"), "role": "admin"},
}


async def authenticate(username: str, password: str, db: AsyncSession) -> dict | None:
    # 1) Check static users (admin/coordenacao)
    user = USERS.get(username)
    if user is not None:
        if not _verify_pw(password, user["password"]):
            return None
        return {"username": username, "role": user["role"], "associado_id": None}

    # 2) Try as decano: look up by Hamilton username (auth_user.username -> associados.usuario_id)
    from models import Associado, Terapeuta, AuthUser

    row = (await db.execute(
        select(Associado.pk_associado, Associado.nome, AuthUser.username, AuthUser.password)
        .join(AuthUser, AuthUser.id == Associado.usuario_id)
        .where(
            AuthUser.username == username.lower(),
            Associado.is_active == True,
            exists(
                select(Terapeuta.pk_terapeuta).where(
                    Terapeuta.fk_decano == Associado.pk_associado,
                    Terapeuta.is_active == True,
                )
            ),
        )
    )).first()

    if row is None:
        return None
    if not _verify_django_password(password, row.password):
        return None

    return {
        "username": row.username,
        "role": "decano",
        "associado_id": row.pk_associado,
        "nome": row.nome,
    }
