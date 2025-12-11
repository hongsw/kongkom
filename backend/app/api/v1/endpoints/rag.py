"""
RAG API Endpoints
보고서 작성 개선을 위한 RAG 기반 AI 서비스 엔드포인트
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from app.services.rag_service import (
    rag_service,
    WritingSuggestion,
    EnhancedText,
    ChatRequest,
    ChatResponse,
)

router = APIRouter()


class SuggestionsRequest(BaseModel):
    content: str
    report_type: str  # "plan" or "performance"
    team_name: str


class SuggestionsResponse(BaseModel):
    suggestions: List[WritingSuggestion]
    context_available: bool


class EnhanceRequest(BaseModel):
    content: str
    report_type: str
    team_name: str


class EnhanceResponse(BaseModel):
    result: EnhancedText


class ContextRequest(BaseModel):
    team_name: str


class ContextResponse(BaseModel):
    team: Optional[Dict[str, Any]]
    projects: List[Dict[str, Any]]
    reports: List[Dict[str, Any]]


@router.post("/suggestions", response_model=SuggestionsResponse)
async def get_writing_suggestions(request: SuggestionsRequest):
    """
    RAG 기반 보고서 작성 개선 제안 생성

    - content: 현재 보고서 내용
    - report_type: 보고서 유형 (plan/performance)
    - team_name: 작성자 소속 팀

    Returns:
        suggestions: 개선 제안 목록 (신뢰도 순 정렬)
        context_available: 팀 컨텍스트 존재 여부
    """
    try:
        suggestions = rag_service.generate_suggestions(
            content=request.content,
            report_type=request.report_type,
            team_name=request.team_name,
        )

        team = rag_service.get_team_context(request.team_name)

        return SuggestionsResponse(
            suggestions=suggestions,
            context_available=team is not None,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/enhance", response_model=EnhanceResponse)
async def enhance_text(request: EnhanceRequest):
    """
    AI 기반 보고서 텍스트 자동 개선

    - content: 원본 보고서 내용
    - report_type: 보고서 유형 (plan/performance)
    - team_name: 작성자 소속 팀

    Returns:
        result: 개선된 텍스트, 변경사항, 예상 점수 향상
    """
    try:
        result = rag_service.enhance_text(
            content=request.content,
            report_type=request.report_type,
            team_name=request.team_name,
        )

        return EnhanceResponse(result=result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/context", response_model=ContextResponse)
async def get_team_context(request: ContextRequest):
    """
    팀 관련 컨텍스트 조회

    - team_name: 조회할 팀 이름

    Returns:
        team: 팀 정보 (멤버, 지표, 성공 패턴)
        projects: 관련 프로젝트 목록
        reports: 관련 보고서 목록
    """
    try:
        context = await rag_service.get_related_context(request.team_name)
        return ContextResponse(**context)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/teams")
async def get_available_teams():
    """사용 가능한 팀 목록 조회"""
    return {
        "teams": list(rag_service.team_contexts.keys())
    }


@router.post("/chat", response_model=ChatResponse)
async def chat_with_rag(request: ChatRequest):
    """
    RAG 기반 대화형 보고서 작성 지원 (OpenAI API 연동)

    - message: 사용자 메시지
    - report_type: 보고서 유형 (plan/performance)
    - team_name: 작성자 소속 팀
    - project_name: 프로젝트 이름
    - current_sections: 현재 작성된 섹션들
    - rag_context: RAG 백데이터 (선택)

    Returns:
        response: AI 응답 메시지
        section_updates: 업데이트할 섹션들
        follow_up_question: 후속 질문 (선택)
        suggested_actions: 추천 액션 목록
        score_preview: 예상 점수
    """
    try:
        result = await rag_service.chat(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
