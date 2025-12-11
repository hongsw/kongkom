from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from app.core.database import get_db

router = APIRouter()


@router.post("/")
async def create_task(
    db: AsyncSession = Depends(get_db),
):
    """Create a new task"""
    return {"message": "Task created"}


@router.get("/")
async def list_tasks(
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """List tasks"""
    return {"tasks": [], "total": 0}


@router.patch("/{task_id}")
async def update_task(
    task_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Update task status"""
    return {"task_id": task_id, "status": "updated"}