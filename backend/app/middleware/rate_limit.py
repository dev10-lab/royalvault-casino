import time
from collections import defaultdict, deque
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import get_settings

settings = get_settings()


class InMemoryRateLimitMiddleware(BaseHTTPMiddleware):
    """Lightweight sliding-window rate limiter with no Redis dependency (free-tier safe)."""

    def __init__(self, app):
        super().__init__(app)
        self.buckets: dict[str, deque[float]] = defaultdict(deque)
        self._last_cleanup = time.monotonic()

    def _cleanup(self, now: float):
        if now - self._last_cleanup < 120:
            return
        self._last_cleanup = now
        cutoff = now - 60.0
        stale = [k for k, dq in self.buckets.items() if not dq or dq[-1] < cutoff]
        for k in stale:
            del self.buckets[k]

    async def dispatch(self, request: Request, call_next):
        if request.url.path in ("/api/health", "/api/docs", "/api/openapi.json", "/"):
            return await call_next(request)

        now = time.monotonic()
        self._cleanup(now)

        client_ip = request.client.host if request.client else "unknown"
        is_auth = request.url.path.startswith("/api/auth/")
        limit = settings.AUTH_RATE_LIMIT_PER_MINUTE if is_auth else settings.RATE_LIMIT_PER_MINUTE
        key = f"{client_ip}:{'auth' if is_auth else 'api'}"

        dq = self.buckets[key]
        cutoff = now - 60.0
        while dq and dq[0] < cutoff:
            dq.popleft()

        if len(dq) >= limit:
            return JSONResponse(
                status_code=429,
                content={"detail": "Rate limit exceeded. Please slow down and try again shortly."},
            )

        dq.append(now)
        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(max(0, limit - len(dq)))
        return response
