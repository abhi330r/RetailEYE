"""Bound multipart request bytes before Starlette finishes spooling the upload."""
from fastapi import HTTPException
from starlette.responses import JSONResponse


class UploadSizeLimitMiddleware:
    def __init__(self, app, max_bytes):
        self.app, self.max_bytes = app, max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("method") != "POST" or scope.get("path") != "/api/video/upload":
            return await self.app(scope, receive, send)
        # Allow a small bounded multipart envelope in addition to the actual file.
        limit = self.max_bytes() + 64 * 1024
        try:
            declared = int(dict(scope.get("headers", [])).get(b"content-length", b"0"))
        except ValueError:
            declared = 0
        if declared > limit:
            return await JSONResponse({"detail": "Upload exceeds the configured video size limit."}, status_code=413)(scope, receive, send)
        received = 0

        async def bounded_receive():
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > limit:
                    raise HTTPException(413, "Upload exceeds the configured video size limit.")
            return message

        await self.app(scope, bounded_receive, send)
