from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from pydantic import BaseModel
from app.core.database import get_db

router = APIRouter()


class ReportSubmission(BaseModel):
    title: str
    content: str
    source: Optional[str] = "web"


class ReportAnalysisResponse(BaseModel):
    status: str  # PASS, NEED_FIX, RESET
    scores: dict
    missing_items: List[str]
    tasks: List[dict]
    feedback: str


@router.post("/submit")
async def submit_report(
    report: ReportSubmission,
    db: AsyncSession = Depends(get_db),
) -> ReportAnalysisResponse:
    """Submit report for analysis"""
    # Placeholder for AI analysis
    return ReportAnalysisResponse(
        status="NEED_FIX",
        scores={"alignment": 62, "logic": 58, "hypothesis_explicitness": False},
        missing_items=["시장 데이터", "리스크 대응안"],
        tasks=[
            {"title": "경쟁사 3개 가격 조사", "assignee": "auto", "priority": "M"},
            {"title": "리스크 가설 3개 정의", "priority": "H"},
        ],
        feedback="전략 정렬도가 부족합니다. 시장 데이터와 리스크 대응안을 보완해주세요.",
    )


@router.get("/{report_id}")
async def get_report(
    report_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get report details"""
    return {"report_id": report_id, "status": "retrieved"}


@router.get("/")
async def list_reports(
    skip: int = 0,
    limit: int = 10,
    db: AsyncSession = Depends(get_db),
):
    """List user's reports"""
    return {"reports": [], "total": 0}