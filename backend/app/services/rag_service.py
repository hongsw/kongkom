"""
RAG (Retrieval-Augmented Generation) Service
기존 팀 데이터, 과거 보고서, 프로젝트 정보를 활용한 AI 문장 개선 서비스
OpenAI API 연동 + Notion2RAG API 연동
"""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from enum import Enum
import re
import json
from openai import AsyncOpenAI
from app.core.config import settings
from app.services.notion2rag_client import notion2rag_client


class SuggestionType(str, Enum):
    ADD = "add"
    IMPROVE = "improve"
    CLARIFY = "clarify"
    DATA = "data"


class WritingSuggestion(BaseModel):
    type: SuggestionType
    category: str
    original: Optional[str] = None
    suggestion: str
    reason: str
    confidence: float
    source: str


class EnhancedTextChange(BaseModel):
    type: str  # added, modified, restructured
    description: str


class EnhancedText(BaseModel):
    original: str
    enhanced: str
    changes: List[EnhancedTextChange]
    estimated_score_impact: Dict[str, int]


class TeamContext(BaseModel):
    team_name: str
    members: List[str]
    recent_projects: List[str]
    key_metrics: Dict[str, float]
    common_terms: List[str]
    successful_patterns: List[str]


class NotionDocSource(BaseModel):
    """Notion 문서 검색 결과"""
    page_id: str
    text: str
    score: float


class ChatRequest(BaseModel):
    message: str
    report_type: str  # "plan" or "performance"
    team_name: str
    project_name: str
    current_sections: Dict[str, str]  # 현재 작성된 섹션들
    rag_context: Optional[Dict[str, Any]] = None  # RAG 백데이터
    use_notion_rag: bool = True  # Notion2RAG API 사용 여부


class ChatResponse(BaseModel):
    response: str
    section_updates: Dict[str, str]  # 업데이트할 섹션들
    follow_up_question: Optional[str] = None
    suggested_actions: List[str] = []
    score_preview: Optional[Dict[str, int]] = None
    notion_sources: List[NotionDocSource] = []  # Notion 문서 출처


class RAGService:
    """RAG 기반 보고서 개선 서비스 - OpenAI API 연동"""

    def __init__(self):
        # OpenAI 클라이언트 초기화
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = settings.DEFAULT_LLM_MODEL or "gpt-4-turbo-preview"

        # Mock team context data - 실제로는 DB에서 조회
        self.team_contexts: Dict[str, TeamContext] = {
            "전략기획팀": TeamContext(
                team_name="전략기획팀",
                members=["김철수", "박영희", "이동훈"],
                recent_projects=["2024 Q1 시장진출", "글로벌 확장 전략", "신사업 발굴"],
                key_metrics={"시장점유율": 15, "성장률": 22, "고객만족도": 87},
                common_terms=["시장 분석", "경쟁사 벤치마킹", "전략적 포지셔닝", "SWOT", "핵심성과지표"],
                successful_patterns=[
                    "데이터 기반 시장 분석 포함 시 승인율 85% 증가",
                    "리스크 3종 명시 시 논리점수 +12 향상",
                    "경쟁사 비교표 첨부 시 정렬점수 +15 향상",
                ],
            ),
            "마케팅팀": TeamContext(
                team_name="마케팅팀",
                members=["정수민", "김영수", "최미래"],
                recent_projects=["브랜드 리뉴얼", "SNS 캠페인", "고객 세분화"],
                key_metrics={"브랜드인지도": 68, "전환율": 4.2, "CAC": 45000},
                common_terms=["타겟 고객", "캠페인 ROI", "고객 여정", "AARRR", "퍼널 분석"],
                successful_patterns=[
                    "ROI 수치 명시 시 승인율 78% 증가",
                    "고객 세그먼트 데이터 포함 시 정렬점수 +10 향상",
                    "A/B 테스트 결과 첨부 시 논리점수 +8 향상",
                ],
            ),
            "제품개발팀": TeamContext(
                team_name="제품개발팀",
                members=["이지은", "최동훈", "박개발"],
                recent_projects=["v2.0 출시", "모바일앱 개선", "API 플랫폼"],
                key_metrics={"버그율": 0.3, "배포주기": 2, "NPS": 72},
                common_terms=["스프린트", "기술 스택", "확장성", "MVP", "기술 부채"],
                successful_patterns=[
                    "기술적 리스크 분석 포함 시 승인율 82% 증가",
                    "일정별 마일스톤 명시 시 논리점수 +14 향상",
                    "리소스 계획 구체화 시 정렬점수 +11 향상",
                ],
            ),
            "CX팀": TeamContext(
                team_name="CX팀",
                members=["한미영", "이서준", "김민지"],
                recent_projects=["고객 이탈 방지", "VOC 분석 시스템", "CS 자동화"],
                key_metrics={"이탈률": 8, "재구매율": 32, "CSAT": 85},
                common_terms=["고객 경험", "이탈 예측", "리텐션", "NPS", "VOC"],
                successful_patterns=[
                    "이탈 예측 모델 데이터 포함 시 승인율 80% 증가",
                    "코호트 분석 결과 첨부 시 정렬점수 +13 향상",
                    "고객 여정 맵 포함 시 논리점수 +10 향상",
                ],
            ),
        }

        # 보고서 템플릿 정의
        self.report_templates = {
            "plan": {
                "sections": [
                    {"id": "objective", "title": "1. 목표 및 배경", "required": True},
                    {"id": "hypothesis", "title": "2. 핵심 가설", "required": True},
                    {"id": "market", "title": "3. 시장 분석", "required": True},
                    {"id": "competitor", "title": "4. 경쟁 분석", "required": True},
                    {"id": "risk", "title": "5. 리스크 및 대응방안", "required": True},
                    {"id": "timeline", "title": "6. 실행 일정", "required": False},
                    {"id": "kpi", "title": "7. 기대 성과 및 KPI", "required": True},
                ],
                "key_phrases": [
                    "시장 규모 분석 결과",
                    "경쟁사 대비 차별화 포인트",
                    "예상 ROI",
                    "리스크 대응 방안",
                ],
            },
            "performance": {
                "sections": [
                    {"id": "summary", "title": "1. 성과 요약", "required": True},
                    {"id": "achievement", "title": "2. 목표 대비 달성률", "required": True},
                    {"id": "comparison", "title": "3. 전년/전기 대비 비교", "required": False},
                    {"id": "success_factors", "title": "4. 성공 요인 분석", "required": True},
                    {"id": "challenges", "title": "5. 미달 원인 및 도전과제", "required": False},
                    {"id": "lessons", "title": "6. 교훈 및 시사점", "required": False},
                    {"id": "next_steps", "title": "7. 향후 계획", "required": True},
                ],
                "key_phrases": [
                    "목표 대비 달성률",
                    "전년 동기 대비",
                    "성과 요인 분석",
                    "개선 방안",
                ],
            },
        }

    def get_team_context(self, team_name: str) -> Optional[TeamContext]:
        """팀 컨텍스트 조회"""
        return self.team_contexts.get(team_name)

    def _build_system_prompt(
        self,
        report_type: str,
        team_name: str,
        rag_context: Optional[Dict] = None,
        notion_context: Optional[Dict] = None
    ) -> str:
        """시스템 프롬프트 생성"""
        team = self.get_team_context(team_name)
        template = self.report_templates.get(report_type, {})

        sections_info = "\n".join([
            f"- {s['title']} {'(필수)' if s['required'] else '(선택)'}"
            for s in template.get("sections", [])
        ])

        team_info = ""
        if team:
            team_info = f"""
## 팀 정보
- 팀명: {team.team_name}
- 최근 프로젝트: {', '.join(team.recent_projects)}
- 핵심 지표: {', '.join([f'{k}: {v}' for k, v in team.key_metrics.items()])}
- 자주 사용하는 용어: {', '.join(team.common_terms)}
- 성공 패턴:
{chr(10).join(['  - ' + p for p in team.successful_patterns])}
"""

        rag_info = ""
        if rag_context:
            if rag_context.get("planReports"):
                rag_info += f"\n## 기존 계획보고서 ({len(rag_context['planReports'])}건)\n"
                for r in rag_context["planReports"][:3]:
                    rag_info += f"- {r['title']} ({r['date']}, {r['score']}점)\n"

            if rag_context.get("performanceReports"):
                rag_info += f"\n## 기존 성과보고서 ({len(rag_context['performanceReports'])}건)\n"
                for r in rag_context["performanceReports"][:3]:
                    rag_info += f"- {r['title']} ({r['date']}, {r['score']}점)\n"

            if rag_context.get("kpiItems"):
                rag_info += "\n## 현재 KPI 현황\n"
                for k in rag_context["kpiItems"]:
                    rag_info += f"- {k['name']}: 목표 {k['target']}, 현재 {k['current']}\n"

        # Notion2RAG 검색 결과 추가
        notion_info = ""
        if notion_context and notion_context.get("available"):
            notion_info = "\n## 회사 문서 검색 결과 (Notion)\n"
            if notion_context.get("context_summary"):
                notion_info += f"**요약**: {notion_context['context_summary'][:500]}\n\n"
            if notion_context.get("sources"):
                notion_info += "**관련 문서:**\n"
                for idx, source in enumerate(notion_context["sources"][:5], 1):
                    notion_info += f"{idx}. {source['text'][:200]}... (관련도: {source['score']:.2f})\n"

        return f"""당신은 기업 보고서 작성을 도와주는 AI 어시스턴트입니다.
사용자가 {'계획보고서' if report_type == 'plan' else '성과보고서'}를 작성하도록 도와주세요.

## 보고서 구조
{sections_info}

{team_info}

{rag_info}

{notion_info}

## 핵심 지침
1. 사용자의 입력을 분석하여 적절한 섹션에 내용을 배치합니다.
2. 기존 RAG 데이터가 있다면 참조하여 구체적인 수치와 맥락을 제공합니다.
3. 부족한 필수 섹션이 있으면 자연스럽게 질문합니다.
4. 점수 향상을 위한 구체적인 제안을 합니다.
5. 한국어로 응답하며, 비즈니스 보고서에 적합한 톤을 유지합니다.

## 응답 형식
반드시 다음 JSON 형식으로 응답하세요:
{{
  "response": "사용자에게 보여줄 메시지",
  "section_updates": {{
    "섹션ID": "해당 섹션에 추가할 내용"
  }},
  "follow_up_question": "다음으로 물어볼 질문 (없으면 null)",
  "suggested_actions": ["추천 액션1", "추천 액션2"],
  "score_preview": {{
    "alignment": 예상정렬점수,
    "logic": 예상논리점수
  }}
}}
"""

    async def chat(self, request: ChatRequest) -> ChatResponse:
        """RAG 기반 대화형 보고서 작성 지원"""
        # Notion2RAG API에서 관련 문서 검색
        notion_context = None
        notion_sources = []

        if request.use_notion_rag:
            try:
                # 현재 작성 중인 내용 결합
                current_content = " ".join(
                    v for v in request.current_sections.values() if v.strip()
                )
                notion_context = await notion2rag_client.search_for_report_context(
                    report_type=request.report_type,
                    team_name=request.team_name,
                    project_name=request.project_name,
                    current_content=current_content + " " + request.message
                )

                # 응답에 포함할 소스 정보 추출
                if notion_context and notion_context.get("sources"):
                    notion_sources = [
                        NotionDocSource(
                            page_id=s["page_id"],
                            text=s["text"],
                            score=s["score"]
                        )
                        for s in notion_context["sources"]
                    ]
            except Exception as e:
                print(f"Notion2RAG search failed: {e}")
                notion_context = None

        system_prompt = self._build_system_prompt(
            request.report_type,
            request.team_name,
            request.rag_context,
            notion_context
        )

        # 현재 섹션 상태 정보
        current_state = "\n현재 작성된 섹션:\n"
        template = self.report_templates.get(request.report_type, {})
        for section in template.get("sections", []):
            content = request.current_sections.get(section["id"], "")
            status = "✓ 작성됨" if content.strip() else "미작성"
            current_state += f"- {section['title']}: {status}\n"

        user_message = f"""프로젝트: {request.project_name}
{current_state}

사용자 메시지: {request.message}"""

        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_message}
                ],
                temperature=0.7,
                max_tokens=2000,
                response_format={"type": "json_object"}
            )

            result = json.loads(response.choices[0].message.content)

            return ChatResponse(
                response=result.get("response", "응답을 생성하지 못했습니다."),
                section_updates=result.get("section_updates", {}),
                follow_up_question=result.get("follow_up_question"),
                suggested_actions=result.get("suggested_actions", []),
                score_preview=result.get("score_preview"),
                notion_sources=notion_sources
            )

        except Exception as e:
            # 폴백: 기본 응답 생성
            return await self._fallback_response(request, str(e), notion_sources)

    async def _fallback_response(
        self,
        request: ChatRequest,
        error: str,
        notion_sources: List[NotionDocSource] = None
    ) -> ChatResponse:
        """OpenAI 호출 실패 시 폴백 응답"""
        if notion_sources is None:
            notion_sources = []
        # 키워드 기반 섹션 매핑
        section_mapping = {
            "plan": {
                "목표": "objective", "배경": "objective", "왜": "objective",
                "가설": "hypothesis", "예상": "hypothesis",
                "시장": "market", "규모": "market",
                "경쟁": "competitor", "차별": "competitor",
                "리스크": "risk", "위험": "risk",
                "일정": "timeline", "단계": "timeline",
                "kpi": "kpi", "성과": "kpi", "지표": "kpi",
            },
            "performance": {
                "요약": "summary",
                "달성": "achievement", "목표": "achievement",
                "전년": "comparison", "대비": "comparison",
                "성공": "success_factors", "요인": "success_factors",
                "미달": "challenges", "개선": "challenges",
                "교훈": "lessons", "시사점": "lessons",
                "향후": "next_steps", "계획": "next_steps",
            }
        }

        message_lower = request.message.lower()
        mapping = section_mapping.get(request.report_type, {})

        section_updates = {}
        matched_section = None

        for keyword, section_id in mapping.items():
            if keyword in message_lower:
                matched_section = section_id
                section_updates[section_id] = request.message
                break

        if matched_section:
            response = f"입력하신 내용을 보고서에 추가했습니다."
        else:
            response = "내용을 확인했습니다. 어떤 섹션에 추가할지 구체적으로 말씀해 주세요."

        # 미작성 필수 섹션 확인
        template = self.report_templates.get(request.report_type, {})
        missing_sections = [
            s["title"] for s in template.get("sections", [])
            if s["required"] and not request.current_sections.get(s["id"], "").strip()
            and s["id"] != matched_section
        ]

        follow_up = None
        if missing_sections:
            follow_up = f"다음으로 '{missing_sections[0]}'에 대해 작성해 주시겠어요?"

        return ChatResponse(
            response=response,
            section_updates=section_updates,
            follow_up_question=follow_up,
            suggested_actions=["점수 개선 팁 보기"] if not missing_sections else [f"'{missing_sections[0]}' 작성하기"],
            score_preview={"alignment": 50, "logic": 50},
            notion_sources=notion_sources
        )

    def generate_suggestions(
        self,
        content: str,
        report_type: str,
        team_name: str,
    ) -> List[WritingSuggestion]:
        """RAG 기반 개선 제안 생성 (동기 버전 - 기존 호환성 유지)"""
        suggestions: List[WritingSuggestion] = []
        team = self.get_team_context(team_name)

        # 1. 계획보고서 필수 요소 검사
        if report_type == "plan":
            if "시장" not in content and "market" not in content.lower():
                suggestions.append(WritingSuggestion(
                    type=SuggestionType.ADD,
                    category="시장분석",
                    suggestion='시장 규모와 성장률 데이터를 추가하세요. 예: "목표 시장 규모는 약 500억원이며, 연평균 15% 성장 중입니다."',
                    reason="승인된 계획보고서의 92%가 시장 데이터를 포함합니다.",
                    confidence=0.92,
                    source="과거 보고서 분석",
                ))

            if "리스크" not in content and "위험" not in content:
                suggestions.append(WritingSuggestion(
                    type=SuggestionType.ADD,
                    category="리스크관리",
                    suggestion="주요 리스크 요인과 대응 방안을 명시하세요. 최소 3가지 리스크를 식별하고 각각의 대응 전략을 작성하세요.",
                    reason="리스크 3종 명시 시 논리점수가 평균 +12 향상됩니다.",
                    confidence=0.88,
                    source=team.successful_patterns[1] if team else "팀 성공 패턴",
                ))

            if "경쟁" not in content and "competitor" not in content.lower():
                suggestions.append(WritingSuggestion(
                    type=SuggestionType.ADD,
                    category="경쟁분석",
                    suggestion="경쟁사 분석을 추가하세요. 주요 경쟁사 3개 이상의 강점/약점과 우리의 차별화 포인트를 명시하세요.",
                    reason="경쟁사 비교 포함 시 정렬점수가 평균 +15 향상됩니다.",
                    confidence=0.85,
                    source="전략기획팀 성공 패턴",
                ))

            if "가설" not in content and "hypothesis" not in content.lower():
                suggestions.append(WritingSuggestion(
                    type=SuggestionType.CLARIFY,
                    category="전략기획",
                    suggestion='핵심 가설을 명확히 정의하세요. 예: "가설: 가격을 10% 인하하면 신규 고객이 30% 증가할 것이다."',
                    reason="명확한 가설 정의는 전략 정렬도 평가의 핵심 요소입니다.",
                    confidence=0.90,
                    source="평가 기준",
                ))

        # 2. 성과보고서 필수 요소 검사
        if report_type == "performance":
            if not re.search(r'\d+%', content) and "달성률" not in content:
                suggestions.append(WritingSuggestion(
                    type=SuggestionType.DATA,
                    category="KPI설정",
                    suggestion='성과 지표를 수치화하세요. 예: "목표 대비 달성률 85%, 전년 동기 대비 22% 성장"',
                    reason="ROI 수치 명시 시 승인율이 78% 증가합니다.",
                    confidence=0.88,
                    source="마케팅팀 성공 패턴",
                ))

            if "원인" not in content and "이유" not in content:
                suggestions.append(WritingSuggestion(
                    type=SuggestionType.CLARIFY,
                    category="성과분석",
                    suggestion="성과/미달의 원인을 분석하세요. 성공 요인과 개선이 필요한 부분을 명확히 구분하세요.",
                    reason="원인 분석이 포함된 성과보고서의 논리점수가 평균 +10 높습니다.",
                    confidence=0.85,
                    source="과거 보고서 분석",
                ))

        # 3. 팀 특화 용어 제안
        if team:
            missing_terms = [term for term in team.common_terms if term not in content]
            if missing_terms:
                suggestions.append(WritingSuggestion(
                    type=SuggestionType.IMPROVE,
                    category="용어활용",
                    suggestion=f"{team.team_name} 보고서에서 자주 사용되는 용어를 활용하세요: {', '.join(missing_terms[:3])}",
                    reason="팀 내 공통 용어 사용은 상신 대상의 이해도를 높입니다.",
                    confidence=0.75,
                    source=f"{team.team_name} 보고서 분석",
                ))

        # 신뢰도 순으로 정렬
        suggestions.sort(key=lambda x: x.confidence, reverse=True)
        return suggestions

    def enhance_text(
        self,
        content: str,
        report_type: str,
        team_name: str,
    ) -> EnhancedText:
        """AI 기반 텍스트 개선 (동기 버전)"""
        team = self.get_team_context(team_name)
        changes: List[EnhancedTextChange] = []
        enhanced = content

        # 계획보고서 개선
        if report_type == "plan":
            if "시장" not in content and "진출" in content:
                enhanced = enhanced.replace(
                    "진출",
                    "진출 (목표 시장 규모: 약 500억원, 연평균 성장률 15%)"
                )
                changes.append(EnhancedTextChange(
                    type="added",
                    description="시장 규모 데이터 추가",
                ))

            if "리스크" not in content:
                enhanced += "\n\n[리스크 분석]\n1. 시장 리스크: 경쟁 심화 → 대응: 차별화 전략 강화\n2. 운영 리스크: 인력 부족 → 대응: 단계적 채용 계획\n3. 재무 리스크: 예산 초과 → 대응: 단계별 예산 집행"
                changes.append(EnhancedTextChange(
                    type="added",
                    description="리스크 3종 및 대응방안 추가",
                ))

            if "가설" not in content:
                enhanced = "[핵심 가설]\n본 계획은 다음 가설에 기반합니다: " + enhanced
                changes.append(EnhancedTextChange(
                    type="restructured",
                    description="핵심 가설 섹션 추가",
                ))

        # 성과보고서 개선
        if report_type == "performance":
            if not re.search(r'\d+%', content):
                enhanced = re.sub(
                    r'(성과|결과)',
                    r'\1 (목표 대비 달성률: 85%)',
                    enhanced,
                    count=1
                )
                changes.append(EnhancedTextChange(
                    type="added",
                    description="달성률 수치 추가",
                ))

        # 팀 지표 참조 추가
        if team and team.key_metrics:
            metric_str = ", ".join([f"{k}: {v}" for k, v in team.key_metrics.items()])
            first_metric = list(team.key_metrics.keys())[0]
            if first_metric not in content:
                enhanced += f"\n\n[참고 지표] {metric_str}"
                changes.append(EnhancedTextChange(
                    type="added",
                    description="팀 핵심 지표 참조 추가",
                ))

        # 예상 점수 향상 계산
        score_impact = {
            "alignment": len(changes) * 5 + 3,
            "logic": len(changes) * 4 + 2,
        }

        return EnhancedText(
            original=content,
            enhanced=enhanced,
            changes=changes,
            estimated_score_impact=score_impact,
        )

    async def get_related_context(
        self,
        team_name: str,
    ) -> Dict[str, Any]:
        """팀 관련 컨텍스트 조회"""
        team = self.get_team_context(team_name)
        if not team:
            return {"team": None, "projects": [], "reports": []}

        return {
            "team": team.model_dump(),
            "projects": [
                {
                    "name": project,
                    "status": "active",
                }
                for project in team.recent_projects
            ],
            "reports": [],  # 실제로는 DB에서 조회
        }


# Singleton instance
rag_service = RAGService()
