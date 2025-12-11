// RAG Context Types and API for AI-powered writing enhancement

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

// Notion 문서 소스 타입
export interface NotionDocSource {
  page_id: string
  text: string
  score: number
}

// API Request/Response Types
export interface ChatRequest {
  message: string
  report_type: 'plan' | 'performance'
  team_name: string
  project_name: string
  current_sections: Record<string, string>
  rag_context?: {
    planReports: { id: string; title: string; date: string; score: number }[]
    performanceReports: { id: string; title: string; date: string; score: number }[]
    kpiItems: { id: string; name: string; target: string; current: string; unit: string }[]
  }
  use_notion_rag?: boolean  // Notion2RAG API 사용 여부 (기본: true)
}

export interface ChatResponse {
  response: string
  section_updates: Record<string, string>
  follow_up_question: string | null
  suggested_actions: string[]
  score_preview: { alignment: number; logic: number } | null
  notion_sources: NotionDocSource[]  // Notion 문서 출처
}

// RAG API Functions
export async function chatWithRAG(request: ChatRequest): Promise<ChatResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/rag/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error('RAG Chat API error:', error)
    // Return fallback response
    return {
      response: '죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      section_updates: {},
      follow_up_question: null,
      suggested_actions: ['다시 시도하기'],
      score_preview: null,
      notion_sources: [],
    }
  }
}

export async function getAvailableTeams(): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/rag/teams`)
    if (!response.ok) throw new Error('Failed to fetch teams')
    const data = await response.json()
    return data.teams
  } catch (error) {
    console.error('Failed to fetch teams:', error)
    return ['전략기획팀', '마케팅팀', '제품개발팀', 'CX팀']
  }
}

export interface TeamContext {
  teamName: string
  members: string[]
  recentProjects: string[]
  keyMetrics: Record<string, number>
  commonTerms: string[]
  successfulPatterns: string[]
}

export interface ProjectContext {
  id: string
  name: string
  team: string
  status: 'active' | 'completed' | 'planned'
  startDate: string
  endDate?: string
  objectives: string[]
  keyResults: string[]
  relatedReports: string[]
}

export interface PastReportContext {
  id: string
  title: string
  type: 'plan' | 'performance'
  team: string
  author: string
  status: 'PASS' | 'NEED_FIX' | 'RESET'
  alignmentScore: number
  logicScore: number
  keyPhrases: string[]
  successFactors: string[]
  improvementAreas: string[]
}

export interface ConversationContext {
  id: string
  reportId: string
  suggestions: string[]
  appliedImprovements: string[]
  scoreImpact: number
}

export interface RAGContext {
  teams: TeamContext[]
  projects: ProjectContext[]
  pastReports: PastReportContext[]
  conversations: ConversationContext[]
}

// Mock RAG Data
export const mockRAGContext: RAGContext = {
  teams: [
    {
      teamName: '전략기획팀',
      members: ['김철수', '박영희', '이동훈'],
      recentProjects: ['2024 Q1 시장진출', '글로벌 확장 전략', '신사업 발굴'],
      keyMetrics: { 시장점유율: 15, 성장률: 22, 고객만족도: 87 },
      commonTerms: ['시장 분석', '경쟁사 벤치마킹', '전략적 포지셔닝', 'SWOT', '핵심성과지표'],
      successfulPatterns: [
        '데이터 기반 시장 분석 포함 시 승인율 85% 증가',
        '리스크 3종 명시 시 논리점수 +12 향상',
        '경쟁사 비교표 첨부 시 정렬점수 +15 향상',
      ],
    },
    {
      teamName: '마케팅팀',
      members: ['정수민', '김영수', '최미래'],
      recentProjects: ['브랜드 리뉴얼', 'SNS 캠페인', '고객 세분화'],
      keyMetrics: { 브랜드인지도: 68, 전환율: 4.2, CAC: 45000 },
      commonTerms: ['타겟 고객', '캠페인 ROI', '고객 여정', 'AARRR', '퍼널 분석'],
      successfulPatterns: [
        'ROI 수치 명시 시 승인율 78% 증가',
        '고객 세그먼트 데이터 포함 시 정렬점수 +10 향상',
        'A/B 테스트 결과 첨부 시 논리점수 +8 향상',
      ],
    },
    {
      teamName: '제품개발팀',
      members: ['이지은', '최동훈', '박개발'],
      recentProjects: ['v2.0 출시', '모바일앱 개선', 'API 플랫폼'],
      keyMetrics: { 버그율: 0.3, 배포주기: 2, NPS: 72 },
      commonTerms: ['스프린트', '기술 스택', '확장성', 'MVP', '기술 부채'],
      successfulPatterns: [
        '기술적 리스크 분석 포함 시 승인율 82% 증가',
        '일정별 마일스톤 명시 시 논리점수 +14 향상',
        '리소스 계획 구체화 시 정렬점수 +11 향상',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-001',
      name: '2024 Q1 동남아 시장 진출',
      team: '전략기획팀',
      status: 'active',
      startDate: '2024-01-01',
      objectives: ['베트남 시장 진입', '현지 파트너십 구축', '초기 고객 100건 확보'],
      keyResults: ['시장조사 완료', '파트너 3사 MOU 체결'],
      relatedReports: ['2024 Q1 시장 진출 전략', '동남아 경쟁사 분석'],
    },
    {
      id: 'proj-002',
      name: '고객 이탈 방지 프로그램',
      team: 'CX팀',
      status: 'active',
      startDate: '2023-11-01',
      objectives: ['이탈률 20% 감소', '재구매율 15% 향상', '고객 만족도 90점 달성'],
      keyResults: ['이탈 예측 모델 구축', '리텐션 캠페인 3종 실행'],
      relatedReports: ['고객 이탈 방지 프로그램', '2023 Q4 CX 성과'],
    },
  ],
  pastReports: [
    {
      id: 'report-001',
      title: '2023 Q4 시장 확장 전략',
      type: 'plan',
      team: '전략기획팀',
      author: '김철수',
      status: 'PASS',
      alignmentScore: 88,
      logicScore: 85,
      keyPhrases: [
        '시장 규모 분석 결과',
        '경쟁사 대비 차별화 포인트',
        '예상 ROI 150%',
        '리스크 대응 방안 3가지',
      ],
      successFactors: [
        '구체적인 시장 데이터 제시',
        '명확한 가설과 검증 계획',
        '단계별 실행 로드맵',
      ],
      improvementAreas: [],
    },
    {
      id: 'report-002',
      title: '신규 제품 런칭 계획',
      type: 'plan',
      team: '제품개발팀',
      author: '이지은',
      status: 'NEED_FIX',
      alignmentScore: 62,
      logicScore: 58,
      keyPhrases: ['MVP 개발', '사용자 테스트'],
      successFactors: [],
      improvementAreas: [
        '시장 검증 데이터 부족',
        '경쟁 제품 분석 미흡',
        '리스크 요인 미명시',
      ],
    },
  ],
  conversations: [
    {
      id: 'conv-001',
      reportId: 'report-001',
      suggestions: [
        '경쟁사 가격 비교표를 추가하세요',
        '시장 규모를 수치로 명시하세요',
        '리스크 대응 방안을 3가지 이상 제시하세요',
      ],
      appliedImprovements: [
        '경쟁사 3사 가격 비교표 추가',
        '시장 규모 500억원 명시',
        '리스크 3종(환율, 경쟁, 규제) 및 대응안 작성',
      ],
      scoreImpact: 27,
    },
  ],
}

// RAG-based suggestion generator
export interface WritingSuggestion {
  type: 'add' | 'improve' | 'clarify' | 'data'
  category: string
  original?: string
  suggestion: string
  reason: string
  confidence: number
  source: string
}

export function generateRAGSuggestions(
  content: string,
  reportType: 'plan' | 'performance',
  teamName: string,
  context: RAGContext = mockRAGContext
): WritingSuggestion[] {
  const suggestions: WritingSuggestion[] = []
  const team = context.teams.find(t => t.teamName === teamName)
  const relevantReports = context.pastReports.filter(r => r.status === 'PASS' && r.type === reportType)

  // 1. Check for missing data points based on successful patterns
  if (reportType === 'plan') {
    if (!content.includes('시장') && !content.includes('market')) {
      suggestions.push({
        type: 'add',
        category: '시장분석',
        suggestion: '시장 규모와 성장률 데이터를 추가하세요. 예: "목표 시장 규모는 약 500억원이며, 연평균 15% 성장 중입니다."',
        reason: '승인된 계획보고서의 92%가 시장 데이터를 포함합니다.',
        confidence: 0.92,
        source: '과거 보고서 분석',
      })
    }

    if (!content.includes('리스크') && !content.includes('위험')) {
      suggestions.push({
        type: 'add',
        category: '리스크관리',
        suggestion: '주요 리스크 요인과 대응 방안을 명시하세요. 최소 3가지 리스크를 식별하고 각각의 대응 전략을 작성하세요.',
        reason: '리스크 3종 명시 시 논리점수가 평균 +12 향상됩니다.',
        confidence: 0.88,
        source: team?.successfulPatterns[1] || '팀 성공 패턴',
      })
    }

    if (!content.includes('경쟁') && !content.includes('competitor')) {
      suggestions.push({
        type: 'add',
        category: '경쟁분석',
        suggestion: '경쟁사 분석을 추가하세요. 주요 경쟁사 3개 이상의 강점/약점과 우리의 차별화 포인트를 명시하세요.',
        reason: '경쟁사 비교 포함 시 정렬점수가 평균 +15 향상됩니다.',
        confidence: 0.85,
        source: '전략기획팀 성공 패턴',
      })
    }

    if (!content.includes('가설') && !content.includes('hypothesis')) {
      suggestions.push({
        type: 'clarify',
        category: '전략기획',
        suggestion: '핵심 가설을 명확히 정의하세요. 예: "가설: 가격을 10% 인하하면 신규 고객이 30% 증가할 것이다."',
        reason: '명확한 가설 정의는 전략 정렬도 평가의 핵심 요소입니다.',
        confidence: 0.90,
        source: '평가 기준',
      })
    }
  }

  if (reportType === 'performance') {
    if (!content.match(/\d+%/) && !content.includes('달성률')) {
      suggestions.push({
        type: 'data',
        category: 'KPI설정',
        suggestion: '성과 지표를 수치화하세요. 예: "목표 대비 달성률 85%, 전년 동기 대비 22% 성장"',
        reason: 'ROI 수치 명시 시 승인율이 78% 증가합니다.',
        confidence: 0.88,
        source: '마케팅팀 성공 패턴',
      })
    }

    if (!content.includes('원인') && !content.includes('이유')) {
      suggestions.push({
        type: 'clarify',
        category: '성과분석',
        suggestion: '성과/미달의 원인을 분석하세요. 성공 요인과 개선이 필요한 부분을 명확히 구분하세요.',
        reason: '원인 분석이 포함된 성과보고서의 논리점수가 평균 +10 높습니다.',
        confidence: 0.85,
        source: '과거 보고서 분석',
      })
    }
  }

  // 2. Add team-specific terminology suggestions
  if (team) {
    const missingTerms = team.commonTerms.filter(term => !content.includes(term))
    if (missingTerms.length > 0) {
      suggestions.push({
        type: 'improve',
        category: '용어활용',
        suggestion: `${team.teamName} 보고서에서 자주 사용되는 용어를 활용하세요: ${missingTerms.slice(0, 3).join(', ')}`,
        reason: '팀 내 공통 용어 사용은 상신 대상의 이해도를 높입니다.',
        confidence: 0.75,
        source: `${team.teamName} 보고서 분석`,
      })
    }
  }

  // 3. Suggest based on successful report patterns
  if (relevantReports.length > 0) {
    const topReport = relevantReports.sort((a, b) => b.alignmentScore - a.alignmentScore)[0]
    const unusedPhrases = topReport.keyPhrases.filter(phrase => !content.includes(phrase.substring(0, 5)))
    if (unusedPhrases.length > 0) {
      suggestions.push({
        type: 'improve',
        category: '표현개선',
        suggestion: `성공한 보고서의 표현 패턴을 참고하세요: "${unusedPhrases[0]}"`,
        reason: `"${topReport.title}" 보고서는 정렬점수 ${topReport.alignmentScore}점을 받았습니다.`,
        confidence: 0.80,
        source: '고득점 보고서 패턴',
      })
    }
  }

  return suggestions.sort((a, b) => b.confidence - a.confidence)
}

// AI-enhanced text generator (simulated)
export interface EnhancedText {
  original: string
  enhanced: string
  changes: {
    type: 'added' | 'modified' | 'restructured'
    description: string
  }[]
  estimatedScoreImpact: {
    alignment: number
    logic: number
  }
}

export function enhanceText(
  content: string,
  reportType: 'plan' | 'performance',
  teamName: string,
  context: RAGContext = mockRAGContext
): EnhancedText {
  const team = context.teams.find(t => t.teamName === teamName)
  const changes: EnhancedText['changes'] = []
  let enhanced = content

  // Simulate AI enhancement based on RAG context
  if (reportType === 'plan') {
    if (!content.includes('시장') && content.includes('진출')) {
      enhanced = enhanced.replace(
        /진출/,
        '진출 (목표 시장 규모: 약 500억원, 연평균 성장률 15%)'
      )
      changes.push({
        type: 'added',
        description: '시장 규모 데이터 추가',
      })
    }

    if (!content.includes('리스크')) {
      enhanced += '\n\n[리스크 분석]\n1. 시장 리스크: 경쟁 심화 → 대응: 차별화 전략 강화\n2. 운영 리스크: 인력 부족 → 대응: 단계적 채용 계획\n3. 재무 리스크: 예산 초과 → 대응: 단계별 예산 집행'
      changes.push({
        type: 'added',
        description: '리스크 3종 및 대응방안 추가',
      })
    }

    if (!content.includes('가설')) {
      enhanced = '[핵심 가설]\n본 계획은 다음 가설에 기반합니다: ' + enhanced
      changes.push({
        type: 'restructured',
        description: '핵심 가설 섹션 추가',
      })
    }
  }

  if (reportType === 'performance') {
    if (!content.match(/\d+%/)) {
      enhanced = enhanced.replace(
        /성과|결과/,
        '성과 (목표 대비 달성률: 85%)'
      )
      changes.push({
        type: 'added',
        description: '달성률 수치 추가',
      })
    }
  }

  // Add team-specific context
  if (team && team.keyMetrics) {
    const metricStr = Object.entries(team.keyMetrics)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ')
    if (!content.includes(Object.keys(team.keyMetrics)[0])) {
      enhanced += `\n\n[참고 지표] ${metricStr}`
      changes.push({
        type: 'added',
        description: '팀 핵심 지표 참조 추가',
      })
    }
  }

  return {
    original: content,
    enhanced,
    changes,
    estimatedScoreImpact: {
      alignment: changes.length * 5 + Math.floor(Math.random() * 5),
      logic: changes.length * 4 + Math.floor(Math.random() * 4),
    },
  }
}
