from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.core.config import settings
from app.core.database import init_db
from app.api.v1.api import api_router
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting up AI Strategic Keeper API")
    await init_db()
    yield
    # Shutdown
    logger.info("Shutting down AI Strategic Keeper API")


app = FastAPI(
    title="AI Strategic Keeper API",
    description="AI-powered strategic alignment for organizational reports",
    version="0.9.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API router
app.include_router(api_router, prefix="/api/v1")


@app.get("/")
async def root():
    return {"message": "AI Strategic Keeper API", "version": "0.9.0"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}