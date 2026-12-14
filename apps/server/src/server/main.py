from contextlib import asynccontextmanager

import httpx
from fastapi.exceptions import RequestValidationError
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from server.config import settings
from server.exceptions import GitHubAPIError, LLMReviewError
from server.reviews.router import router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version="0.1.0",
        openapi_url=(
            None if settings.is_production else f"{settings.API_PREFIX}/openapi.json"
        ),
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None if settings.is_production else "/redoc",
        lifespan=lifespan,
    )

    @app.exception_handler(GitHubAPIError)
    async def github_api_error_handler(
        request: Request, exc: GitHubAPIError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail},
        )

    @app.exception_handler(LLMReviewError)
    async def llm_review_error_handler(
        request: Request, exc: LLMReviewError
    ) -> JSONResponse:
        return JSONResponse(status_code=502, content={"detail": exc.detail})

    @app.exception_handler(httpx.HTTPStatusError)
    async def http_status_error_handler(
        request: Request, exc: httpx.HTTPStatusError
    ) -> JSONResponse:
        upstream_status = exc.response.status_code
        status_code = upstream_status if upstream_status in (404, 422) else 502
        detail = (
            "Upstream resource not found."
            if status_code == 404
            else "Upstream rejected the request."
            if status_code == 422
            else "Upstream service request failed."
        )
        return JSONResponse(status_code=status_code, content={"detail": detail})

    @app.exception_handler(RequestValidationError)
    async def request_validation_error_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={"detail": "Request validation failed."},
        )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    async def health_check():
        return {"status": "ok"}

    app.include_router(router, prefix=settings.API_PREFIX)

    return app


app = create_app()
