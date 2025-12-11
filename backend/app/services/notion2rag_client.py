"""
Notion2RAG API Client
회사 Notion 문서에서 계획/보고 관련 정보를 검색하는 클라이언트
"""

import httpx
from typing import Optional, List, Dict, Any
from pydantic import BaseModel

from app.core.config import settings


class NotionRAGSource(BaseModel):
    """검색된 문서 소스"""
    page_id: str
    text: str
    score: float
    metadata: Dict[str, Any] = {}


class NotionRAGResponse(BaseModel):
    """Notion2RAG API 응답"""
    answer: str
    sources: List[NotionRAGSource]
    query: str
    model_used: str


class Notion2RAGClient:
    """Notion2RAG API 클라이언트"""

    def __init__(self):
        self.base_url = settings.NOTION2RAG_API_URL
        self.api_key = settings.NOTION2RAG_API_KEY
        self.headers = {
            "X-API-Key": self.api_key,
            "Content-Type": "application/json",
        }

    async def health_check(self) -> bool:
        """서비스 상태 확인"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/health",
                    timeout=5.0
                )
                return response.status_code == 200
        except Exception:
            return False

    async def query(
        self,
        query: str,
        top_k: int = 5,
        temperature: float = 0.7
    ) -> Optional[NotionRAGResponse]:
        """
        Notion 문서에서 관련 정보 검색

        Args:
            query: 검색 질문 (최대 1000자)
            top_k: 검색할 문서 수 (1-20)
            temperature: LLM 온도 (0-2)

        Returns:
            NotionRAGResponse 또는 None (실패 시)
        """
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/api/v1/query",
                    headers=self.headers,
                    json={
                        "query": query[:1000],  # 최대 1000자 제한
                        "top_k": min(max(top_k, 1), 20),  # 1-20 범위
                        "temperature": min(max(temperature, 0), 2),  # 0-2 범위
                    },
                    timeout=30.0
                )

                if response.status_code == 200:
                    data = response.json()
                    return NotionRAGResponse(
                        answer=data.get("answer", ""),
                        sources=[
                            NotionRAGSource(**source)
                            for source in data.get("sources", [])
                        ],
                        query=data.get("query", query),
                        model_used=data.get("model_used", "unknown")
                    )
                else:
                    print(f"Notion2RAG API error: {response.status_code} - {response.text}")
                    return None

        except httpx.TimeoutException:
            print("Notion2RAG API timeout")
            return None
        except Exception as e:
            print(f"Notion2RAG API error: {e}")
            return None

    async def search_for_report_context(
        self,
        report_type: str,
        team_name: str,
        project_name: str,
        current_content: str
    ) -> Dict[str, Any]:
        """
        보고서 작성에 필요한 컨텍스트 검색

        Args:
            report_type: 보고서 유형 (plan/performance)
            team_name: 팀 이름
            project_name: 프로젝트 이름
            current_content: 현재 작성 중인 내용

        Returns:
            검색된 컨텍스트 정보
        """
        # 보고서 유형에 따른 검색 쿼리 생성
        if report_type == "plan":
            queries = [
                f"{team_name} {project_name} 계획 목표",
                f"{team_name} 전략 방향성",
                f"{project_name} 관련 이전 계획",
            ]
        else:  # performance
            queries = [
                f"{team_name} {project_name} 실적 성과",
                f"{team_name} KPI 지표 결과",
                f"{project_name} 진행 상황",
            ]

        # 현재 내용 기반 추가 검색
        if current_content and len(current_content) > 20:
            # 현재 내용에서 키워드 추출하여 검색
            queries.append(f"{team_name} {current_content[:200]}")

        # 모든 쿼리 실행 및 결과 수집
        all_sources = []
        answers = []

        for query in queries[:3]:  # 최대 3개 쿼리
            result = await self.query(query, top_k=3)
            if result:
                answers.append(result.answer)
                all_sources.extend(result.sources)

        # 중복 제거 및 점수 기준 정렬
        unique_sources = {}
        for source in all_sources:
            if source.page_id not in unique_sources:
                unique_sources[source.page_id] = source
            elif source.score > unique_sources[source.page_id].score:
                unique_sources[source.page_id] = source

        sorted_sources = sorted(
            unique_sources.values(),
            key=lambda x: x.score,
            reverse=True
        )[:5]  # 상위 5개만

        return {
            "available": len(sorted_sources) > 0,
            "context_summary": " ".join(answers) if answers else None,
            "sources": [
                {
                    "page_id": s.page_id,
                    "text": s.text[:500],  # 텍스트 길이 제한
                    "score": s.score,
                }
                for s in sorted_sources
            ],
            "queries_used": queries[:3],
        }


# 싱글톤 인스턴스
notion2rag_client = Notion2RAGClient()
