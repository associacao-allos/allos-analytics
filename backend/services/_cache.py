"""In-memory TTL cache for service functions."""
from cachetools import TTLCache
from functools import wraps
import hashlib
import inspect
import json

# Separate caches per domain with different TTLs (seconds)
_caches: dict[str, TTLCache] = {
    "dashboard": TTLCache(maxsize=32, ttl=300),
    "filtros": TTLCache(maxsize=2, ttl=600),
    "terapeutas_list": TTLCache(maxsize=32, ttl=300),
    "terapeuta_detalhe": TTLCache(maxsize=64, ttl=180),
    "comparativo": TTLCache(maxsize=8, ttl=300),
    "clinico": TTLCache(maxsize=32, ttl=300),
    "supervisao": TTLCache(maxsize=64, ttl=180),
    "financeiro": TTLCache(maxsize=32, ttl=300),
}


def cached(cache_name: str):
    """Decorator that caches async service function results by arguments (excluding db session)."""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Build cache key from function name + all args (skip db session)
            sig = inspect.signature(func)
            params = list(sig.parameters.keys())
            key_parts = [func.__name__]
            for i, arg in enumerate(args):
                name = params[i] if i < len(params) else f"arg{i}"
                if name == "db":
                    continue
                key_parts.append(f"{name}={arg}")
            for k, v in sorted(kwargs.items()):
                if k == "db":
                    continue
                key_parts.append(f"{k}={v}")
            key = hashlib.md5(json.dumps(key_parts).encode()).hexdigest()

            cache = _caches[cache_name]
            if key in cache:
                return cache[key]

            result = await func(*args, **kwargs)
            cache[key] = result
            return result
        return wrapper
    return decorator
