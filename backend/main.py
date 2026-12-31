from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import auth
from app.api.routes import workspaces
from app.api.routes import documents
from app.api.routes import chat
from app.api.routes import dashboard

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    prefix="/api/auth",
    router=auth.router,
    tags=["Authentication"]
)

app.include_router(
    prefix="/api/dashboard",
    router=dashboard.router,
    tags=["Dashboard"]
)

app.include_router(
    prefix="/api",
    router=chat.router,
    tags=["Chat"]
)

app.include_router(
    prefix="/api/workspaces",
    router=workspaces.router,
    tags=["Workspaces"]
)

app.include_router(
    prefix="/api/documents",
    router=documents.router,
    tags=["Documents"]
)

