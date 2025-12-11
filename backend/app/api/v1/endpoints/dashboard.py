from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from datetime import datetime, timedelta
from app.core.database import get_db

router = APIRouter()


@router.get("/overview")
async def get_organization_overview(
    db: AsyncSession = Depends(get_db),
):
    """Get organization overview metrics"""
    return {
        "avg_alignment_score": 75.5,
        "avg_logic_score": 82.3,
        "hypothesis_ratio": 0.65,
        "first_pass_rate": 0.42,
        "avg_rework_tasks": 2.3,
        "lead_time_change": -15.2,
    }


@router.get("/team/{team_id}")
async def get_team_dashboard(
    team_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get team-specific dashboard"""
    return {
        "team_id": team_id,
        "metrics": {
            "avg_alignment_score": 78.0,
            "avg_logic_score": 85.0,
            "reports_submitted": 45,
            "reports_passed": 19,
        },
    }


@router.get("/trends")
async def get_report_quality_trends(
    period: str = "30d",
    db: AsyncSession = Depends(get_db),
):
    """Get report quality trends"""
    return {
        "period": period,
        "trends": [],
    }


@router.get("/violations")
async def get_top_violations(
    limit: int = 5,
    db: AsyncSession = Depends(get_db),
):
    """Get top strategy violations"""
    return {
        "violations": [
            {"pattern": "모호한 표현", "count": 23},
            {"pattern": "지표 없음", "count": 18},
            {"pattern": "가설 불명확", "count": 15},
        ]
    }