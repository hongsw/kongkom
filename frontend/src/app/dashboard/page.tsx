'use client'

import { useState, useRef, useEffect } from 'react'
import { chatWithRAG, ChatResponse } from '@/lib/rag-context'

type ReportType = 'plan' | 'performance'

interface User {
  id: string
  name: string
  team: string
  position: string
}

interface Project {
  id: string
  name: string
  team: string
  status: 'active' | 'completed' | 'planned'
  description: string
  // RAG 백데이터 정보
  ragData?: {
    planReports: { id: string; title: string; date: string; score: number }[]
    performanceReports: { id: string; title: string; date: string; score: number }[]
    kpiItems: { id: string; name: string; target: string; current: string; unit: string }[]
    lastUpdated: string
  }
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  type?: 'text' | 'suggestion' | 'score-preview' | 'action' | 'template'
  suggestions?: string[]
  scorePreview?: {
    alignment: number
    logic: number
    status: string
  }
}

// 보고서 템플릿 섹션 인터페이스
interface TemplateSection {
  id: string
  title: string
  placeholder: string
  guide: string
  required: boolean
  keywords: string[] // 점수 향상에 도움되는 키워드
}

// 계획보고서 템플릿
const planReportTemplate: TemplateSection[] = [
  {
    id: 'objective',
    title: '1. 목표 및 배경',
    placeholder: '이 프로젝트의 핵심 목표와 추진 배경을 작성하세요...',
    guide: '💡 왜 이 프로젝트가 필요한지, 어떤 문제를 해결하려는지 명확히 기술하세요.',
    required: true,
    keywords: ['목표', '배경', '필요성', '문제'],
  },
  {
    id: 'hypothesis',
    title: '2. 핵심 가설',
    placeholder: '예: "가격을 10% 인하하면 신규 고객이 30% 증가할 것이다"',
    guide: '💡 검증 가능한 가설을 수치와 함께 명확히 정의하세요. 가설이 명확할수록 정렬 점수가 높아집니다.',
    required: true,
    keywords: ['가설', '예상', '증가', '감소', '%'],
  },
  {
    id: 'market',
    title: '3. 시장 분석',
    placeholder: '목표 시장의 규모, 성장률, 주요 트렌드를 작성하세요...',
    guide: '💡 시장 규모(억원), 성장률(%), TAM/SAM/SOM 분석을 포함하면 +15점 향상',
    required: true,
    keywords: ['시장', '규모', '성장률', '억원', 'TAM', 'SAM'],
  },
  {
    id: 'competitor',
    title: '4. 경쟁 분석',
    placeholder: '주요 경쟁사 3개 이상과 차별화 포인트를 작성하세요...',
    guide: '💡 경쟁사별 강점/약점, 우리의 차별화 전략을 표로 정리하면 +12점 향상',
    required: true,
    keywords: ['경쟁', '경쟁사', '차별화', '강점', '약점'],
  },
  {
    id: 'risk',
    title: '5. 리스크 및 대응방안',
    placeholder: '예상 리스크 3가지 이상과 각각의 대응 방안을 작성하세요...',
    guide: '💡 리스크 유형(시장/운영/재무), 발생 확률, 영향도, 대응 전략을 포함하세요.',
    required: true,
    keywords: ['리스크', '위험', '대응', '방안', '전략'],
  },
  {
    id: 'timeline',
    title: '6. 실행 일정',
    placeholder: '주요 마일스톤과 일정을 작성하세요...',
    guide: '💡 단계별 일정, 담당자, 산출물을 명시하면 논리 점수가 +8점 향상됩니다.',
    required: false,
    keywords: ['일정', '단계', '마일스톤', '주차', '월'],
  },
  {
    id: 'kpi',
    title: '7. 기대 성과 및 KPI',
    placeholder: '목표 수치와 측정 방법을 작성하세요...',
    guide: '💡 정량적 KPI(매출, 전환율, 고객수 등)와 목표치를 구체적으로 명시하세요.',
    required: true,
    keywords: ['KPI', '성과', '목표', '%', '억', '만'],
  },
]

// 성과보고서 템플릿
const performanceReportTemplate: TemplateSection[] = [
  {
    id: 'summary',
    title: '1. 성과 요약',
    placeholder: '핵심 성과를 한 문장으로 요약하세요...',
    guide: '💡 전체 성과를 수치와 함께 간결하게 요약하세요.',
    required: true,
    keywords: ['달성', '성과', '결과'],
  },
  {
    id: 'achievement',
    title: '2. 목표 대비 달성률',
    placeholder: '예: "매출 목표 100억 대비 실적 85억 (달성률 85%)"',
    guide: '💡 KPI별로 목표치, 실적, 달성률을 명확히 기술하세요. 수치가 구체적일수록 논리 점수가 높아집니다.',
    required: true,
    keywords: ['달성률', '목표', '실적', '%', '대비'],
  },
  {
    id: 'comparison',
    title: '3. 전년/전기 대비 비교',
    placeholder: '전년 동기 대비 성장률 또는 변화를 작성하세요...',
    guide: '💡 YoY, QoQ 비교 데이터를 포함하면 논리 완성도가 높아집니다.',
    required: false,
    keywords: ['전년', '동기', '대비', '성장', 'YoY', 'QoQ'],
  },
  {
    id: 'success_factors',
    title: '4. 성공 요인 분석',
    placeholder: '목표를 달성한(또는 초과한) 주요 요인을 분석하세요...',
    guide: '💡 정량적 근거와 함께 성공 요인을 분석하세요.',
    required: true,
    keywords: ['요인', '분석', '성공', '원인'],
  },
  {
    id: 'challenges',
    title: '5. 미달 원인 및 도전과제',
    placeholder: '목표 미달 항목의 원인과 향후 극복 방안을 작성하세요...',
    guide: '💡 솔직한 원인 분석과 구체적인 개선 방안이 정렬 점수를 높입니다.',
    required: false,
    keywords: ['미달', '원인', '개선', '도전', '해결'],
  },
  {
    id: 'lessons',
    title: '6. 교훈 및 시사점',
    placeholder: '이번 성과에서 얻은 교훈과 조직에 대한 시사점을 작성하세요...',
    guide: '💡 향후 프로젝트에 적용할 수 있는 구체적인 교훈을 도출하세요.',
    required: false,
    keywords: ['교훈', '시사점', '학습', '적용'],
  },
  {
    id: 'next_steps',
    title: '7. 향후 계획',
    placeholder: '다음 분기/단계의 계획과 목표를 작성하세요...',
    guide: '💡 구체적인 액션 아이템과 일정을 포함하면 논리 점수가 향상됩니다.',
    required: true,
    keywords: ['계획', '향후', '다음', '액션', '일정'],
  },
]

// Mock data
const mockUsers: User[] = [
  { id: '1', name: '김철수', team: '전략기획팀', position: '과장' },
  { id: '2', name: '이지은', team: '제품개발팀', position: '대리' },
  { id: '3', name: '정수민', team: '마케팅팀', position: '차장' },
  { id: '4', name: '한미영', team: 'CX팀', position: '과장' },
  { id: '5', name: '박서연', team: '운영팀', position: '대리' },
]

const mockProjects: Project[] = [
  {
    id: '1',
    name: '2024 Q1 동남아 시장 진출',
    team: '전략기획팀',
    status: 'active',
    description: '베트남, 태국 시장 진출 전략',
    ragData: {
      planReports: [
        { id: 'p1', title: '동남아 시장 진출 1차 계획', date: '2023-10-15', score: 78 },
        { id: 'p2', title: '베트남 시장 분석 보고서', date: '2023-11-20', score: 85 },
        { id: 'p3', title: '태국 파트너십 전략', date: '2023-12-05', score: 72 },
      ],
      performanceReports: [
        { id: 'r1', title: '2023 Q4 시장조사 성과', date: '2024-01-10', score: 82 },
      ],
      kpiItems: [
        { id: 'k1', name: '신규 파트너 확보', target: '10개', current: '4개', unit: '개' },
        { id: 'k2', name: '시장점유율', target: '5%', current: '2%', unit: '%' },
        { id: 'k3', name: '현지 매출', target: '50억', current: '12억', unit: '원' },
      ],
      lastUpdated: '2024-01-10'
    }
  },
  {
    id: '2',
    name: '신규 제품 v2.0 출시',
    team: '제품개발팀',
    status: 'active',
    description: 'MVP 기반 신규 버전 개발',
    ragData: {
      planReports: [
        { id: 'p4', title: 'v2.0 기능 기획서', date: '2023-09-01', score: 88 },
        { id: 'p5', title: 'UX 개선 계획', date: '2023-10-15', score: 75 },
      ],
      performanceReports: [
        { id: 'r2', title: 'v1.5 출시 성과 리뷰', date: '2023-08-30', score: 90 },
        { id: 'r3', title: 'MVP 테스트 결과', date: '2023-12-20', score: 78 },
      ],
      kpiItems: [
        { id: 'k4', name: 'NPS 점수', target: '70점', current: '65점', unit: '점' },
        { id: 'k5', name: '버그 발생률', target: '0.5%', current: '0.8%', unit: '%' },
        { id: 'k6', name: 'DAU', target: '50,000', current: '35,000', unit: '명' },
      ],
      lastUpdated: '2023-12-20'
    }
  },
  {
    id: '3',
    name: '고객 이탈 방지 프로그램',
    team: 'CX팀',
    status: 'active',
    description: '리텐션 캠페인 및 예측 모델',
    ragData: {
      planReports: [
        { id: 'p6', title: '이탈 예측 모델 설계', date: '2023-11-01', score: 70 },
      ],
      performanceReports: [],
      kpiItems: [
        { id: 'k7', name: '이탈률', target: '5%', current: '8%', unit: '%' },
        { id: 'k8', name: '재구매율', target: '40%', current: '32%', unit: '%' },
      ],
      lastUpdated: '2023-11-01'
    }
  },
  {
    id: '4',
    name: '브랜드 리뉴얼 캠페인',
    team: '마케팅팀',
    status: 'active',
    description: 'SNS 중심 브랜드 인지도 강화',
    ragData: {
      planReports: [
        { id: 'p7', title: '브랜드 전략 수립', date: '2023-07-15', score: 82 },
        { id: 'p8', title: 'SNS 캠페인 계획', date: '2023-09-01', score: 79 },
        { id: 'p9', title: '인플루언서 협업 계획', date: '2023-10-20', score: 85 },
        { id: 'p10', title: '2024 마케팅 로드맵', date: '2023-12-15', score: 88 },
      ],
      performanceReports: [
        { id: 'r4', title: '2023 상반기 캠페인 성과', date: '2023-07-01', score: 75 },
        { id: 'r5', title: '2023 하반기 SNS 성과', date: '2024-01-05', score: 92 },
      ],
      kpiItems: [
        { id: 'k9', name: '브랜드 인지도', target: '60%', current: '52%', unit: '%' },
        { id: 'k10', name: 'SNS 팔로워', target: '100만', current: '78만', unit: '명' },
        { id: 'k11', name: '광고 ROI', target: '300%', current: '250%', unit: '%' },
        { id: 'k12', name: '전환율', target: '5%', current: '4.2%', unit: '%' },
      ],
      lastUpdated: '2024-01-05'
    }
  },
  {
    id: '5',
    name: '운영 효율화 프로젝트',
    team: '운영팀',
    status: 'active',
    description: '프로세스 자동화 및 비용 절감'
    // 신규 프로젝트 - RAG 데이터 없음
  },
]

const mockApprovers = [
  { name: '박영희 팀장', position: '전략기획팀장' },
  { name: '최동훈 상무', position: '제품본부장' },
  { name: '김영수 팀장', position: '마케팅팀장' },
  { name: '이준호 이사', position: '고객경험본부장' },
  { name: '강지훈 본부장', position: '영업본부장' },
]

export default function DashboardPage() {
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [reportType, setReportType] = useState<ReportType>('plan')
  const [approver, setApprover] = useState(mockApprovers[0])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [reportContent, setReportContent] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // 보고서 템플릿 상태
  const [templateSections, setTemplateSections] = useState<Record<string, string>>({})
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const [showTemplate, setShowTemplate] = useState(true) // 템플릿 모드 표시

  // RAG 데이터 모달 상태
  const [showRagModal, setShowRagModal] = useState(false)
  const [ragModalTab, setRagModalTab] = useState<'plans' | 'performance' | 'kpi'>('plans')

  // 현재 보고서 유형에 맞는 템플릿 가져오기
  const currentTemplate = reportType === 'plan' ? planReportTemplate : performanceReportTemplate

  const filteredProjects = selectedUser
    ? mockProjects.filter(p => p.team === selectedUser.team)
    : mockProjects

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // 보고서 유형 변경 시 템플릿 초기화
  useEffect(() => {
    setTemplateSections({})
    setActiveSection(null)
  }, [reportType])

  // Initialize chat when user and project are selected
  useEffect(() => {
    if (selectedUser && selectedProject) {
      const welcomeMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `안녕하세요, ${selectedUser.name}님! "${selectedProject.name}" 프로젝트의 ${reportType === 'plan' ? '계획보고서' : '성과보고서'}를 작성해 드릴게요.\n\n어떤 내용을 보고하고 싶으신가요? 자유롭게 말씀해 주세요.`,
        timestamp: new Date(),
        type: 'text',
      }
      setMessages([welcomeMessage])
    }
  }, [selectedUser, selectedProject, reportType])

  // 템플릿 섹션별 완성도 계산
  const calculateSectionCompletion = () => {
    const completion: Record<string, { filled: boolean; score: number }> = {}

    currentTemplate.forEach(section => {
      const content = templateSections[section.id] || ''
      const wordCount = content.trim().length
      const hasKeywords = section.keywords.some(kw => content.includes(kw))

      completion[section.id] = {
        filled: wordCount > 20,
        score: wordCount > 50 && hasKeywords ? 100 : wordCount > 20 ? 60 : wordCount > 0 ? 30 : 0
      }
    })

    return completion
  }

  // 전체 보고서 내용 합치기
  const getFullReportContent = () => {
    return currentTemplate
      .map(section => {
        const content = templateSections[section.id] || ''
        return content ? `[${section.title}]\n${content}` : ''
      })
      .filter(Boolean)
      .join('\n\n')
  }

  const calculateExpectedScore = (content?: string): { alignment: number; logic: number; status: string; sectionScores: Record<string, number> } => {
    const fullContent = content || getFullReportContent()
    let alignment = 30
    let logic = 30
    const sectionScores: Record<string, number> = {}

    // 섹션별 점수 계산
    currentTemplate.forEach(section => {
      const sectionContent = templateSections[section.id] || ''
      let sectionScore = 0

      if (sectionContent.trim().length > 0) {
        // 기본 점수 (작성함)
        sectionScore += 5

        // 키워드 포함 시 추가 점수
        const keywordMatches = section.keywords.filter(kw =>
          sectionContent.includes(kw) || fullContent.includes(kw)
        ).length
        sectionScore += keywordMatches * 2

        // 충분한 내용 작성 시 추가 점수
        if (sectionContent.length > 50) sectionScore += 3
        if (sectionContent.length > 100) sectionScore += 2

        // 필수 섹션 가중치
        if (section.required) {
          sectionScore *= 1.5
        }
      }

      sectionScores[section.id] = Math.min(sectionScore, 15)

      // 정렬/논리 점수에 반영
      if (['objective', 'hypothesis', 'market', 'competitor', 'summary', 'success_factors'].includes(section.id)) {
        alignment += sectionScores[section.id]
      } else {
        logic += sectionScores[section.id]
      }
    })

    // 추가 점수 (기존 로직 유지)
    if (fullContent.includes('시장') || fullContent.includes('market')) alignment += 5
    if (fullContent.includes('경쟁') || fullContent.includes('competitor')) alignment += 5
    if (fullContent.includes('리스크') || fullContent.includes('위험')) logic += 5
    if (/\d+%/.test(fullContent) || /\d+억/.test(fullContent)) logic += 5

    // Cap at 95
    alignment = Math.min(alignment, 95)
    logic = Math.min(logic, 95)

    const avg = (alignment + logic) / 2
    let status = 'RESET'
    if (avg >= 70) status = 'PASS'
    else if (avg >= 50) status = 'NEED_FIX'

    return { alignment, logic, status, sectionScores }
  }

  const generateAIResponse = (userMessage: string): ChatMessage[] => {
    const responses: ChatMessage[] = []
    const lowerMsg = userMessage.toLowerCase()

    // Accumulate report content
    const newContent = reportContent + '\n' + userMessage
    setReportContent(newContent)

    // Calculate expected score
    const score = calculateExpectedScore(newContent)

    // Generate contextual suggestions
    const suggestions: string[] = []

    if (!newContent.includes('시장') && reportType === 'plan') {
      suggestions.push('시장 규모와 성장률을 추가하면 정렬 점수가 +15 향상됩니다')
    }
    if (!newContent.includes('리스크') && reportType === 'plan') {
      suggestions.push('리스크 요인 3가지와 대응방안을 추가해 보세요')
    }
    if (!newContent.includes('경쟁') && reportType === 'plan') {
      suggestions.push('경쟁사 분석을 추가하면 전략 정렬도가 높아집니다')
    }
    if (!/\d+%/.test(newContent)) {
      suggestions.push('구체적인 수치(%, 금액)를 포함하면 논리 점수가 올라갑니다')
    }

    // Main response
    let responseText = ''

    if (lowerMsg.includes('목표') || lowerMsg.includes('진출') || lowerMsg.includes('시장')) {
      responseText = `좋습니다! ${selectedProject?.name}의 핵심 목표를 잘 정리해 주셨네요.\n\n`
      if (!newContent.includes('경쟁')) {
        responseText += '💡 경쟁사 분석을 추가하면 더 설득력 있는 보고서가 됩니다. 주요 경쟁사와 차별점을 말씀해 주시겠어요?'
      } else {
        responseText += '다음으로, 예상되는 리스크와 대응 방안을 알려주세요.'
      }
    } else if (lowerMsg.includes('경쟁') || lowerMsg.includes('competitor')) {
      responseText = `경쟁 분석 내용을 잘 정리했습니다! ✅\n\n다음으로, 이 프로젝트의 주요 리스크 요인은 무엇인가요? 최소 3가지 리스크와 대응 방안을 함께 알려주세요.`
    } else if (lowerMsg.includes('리스크') || lowerMsg.includes('위험')) {
      responseText = `리스크 분석이 추가되어 논리 완성도가 높아졌습니다! 📈\n\n마지막으로, 예상 성과와 KPI를 정리해 주시면 보고서가 완성됩니다.`
    } else if (lowerMsg.includes('성과') || lowerMsg.includes('kpi') || lowerMsg.includes('목표치')) {
      responseText = `훌륭합니다! 보고서 내용이 충분히 모였습니다. 🎉\n\n현재 예상 점수를 확인해 보시고, 제출하시거나 추가 수정하실 수 있습니다.`
      setShowPreview(true)
    } else {
      responseText = `네, 내용을 잘 받았습니다.\n\n더 추가하실 내용이 있으신가요? 아래 제안을 참고해 보세요.`
    }

    responses.push({
      id: Date.now().toString(),
      role: 'assistant',
      content: responseText,
      timestamp: new Date(),
      type: 'text',
    })

    // Add score preview
    responses.push({
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      type: 'score-preview',
      scorePreview: score,
    })

    // Add suggestions if any
    if (suggestions.length > 0) {
      responses.push({
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: '개선 제안',
        timestamp: new Date(),
        type: 'suggestion',
        suggestions: suggestions.slice(0, 3),
      })
    }

    return responses
  }

  const handleSendMessage = () => {
    if (!inputValue.trim() || !selectedUser || !selectedProject) return

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
      type: 'text',
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsTyping(true)

    // Simulate AI typing
    setTimeout(() => {
      const aiResponses = generateAIResponse(inputValue)
      setMessages(prev => [...prev, ...aiResponses])
      setIsTyping(false)
    }, 1000)
  }

  const handleSuggestionClick = (suggestion: string) => {
    // Extract action from suggestion
    if (suggestion.includes('시장')) {
      setInputValue('시장 규모는 약 500억원이며, 연평균 15% 성장 중입니다.')
    } else if (suggestion.includes('리스크')) {
      setInputValue('주요 리스크: 1) 환율 변동 - 헤지 전략 수립, 2) 경쟁 심화 - 차별화 강화, 3) 인력 부족 - 단계적 채용')
    } else if (suggestion.includes('경쟁')) {
      setInputValue('주요 경쟁사 A, B, C 대비 가격 10% 저렴하고, 기능은 20% 우수합니다.')
    } else if (suggestion.includes('수치')) {
      setInputValue('목표 달성률 85%, 매출 성장 22%, 고객 만족도 90점을 목표로 합니다.')
    }
  }

  // RAG 기반 채팅 처리 함수 - 백엔드 OpenAI API 연동
  const handleRAGChat = async () => {
    if (!inputValue.trim() || !selectedUser || !selectedProject) return

    const userInput = inputValue.trim()

    // 사용자 메시지 추가
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userInput,
      timestamp: new Date(),
      type: 'text',
    }
    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsTyping(true)

    try {
      // 백엔드 RAG API 호출
      const response = await chatWithRAG({
        message: userInput,
        report_type: reportType,
        team_name: selectedUser.team,
        project_name: selectedProject.name,
        current_sections: templateSections,
        rag_context: selectedProject.ragData ? {
          planReports: selectedProject.ragData.planReports,
          performanceReports: selectedProject.ragData.performanceReports,
          kpiItems: selectedProject.ragData.kpiItems,
        } : undefined,
      })

      const responses: ChatMessage[] = []

      // 1. AI 응답 메시지 추가
      responses.push({
        id: Date.now().toString(),
        role: 'assistant',
        content: response.response,
        timestamp: new Date(),
        type: 'text',
      })

      // 2. 섹션 업데이트 적용
      if (response.section_updates && Object.keys(response.section_updates).length > 0) {
        setTemplateSections(prev => {
          const updated = { ...prev }
          for (const [sectionId, content] of Object.entries(response.section_updates)) {
            updated[sectionId] = prev[sectionId]
              ? `${prev[sectionId]}\n\n${content}`
              : content
          }
          return updated
        })
      }

      // 3. 후속 질문 추가
      if (response.follow_up_question) {
        responses.push({
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `\n\n❓ ${response.follow_up_question}`,
          timestamp: new Date(),
          type: 'text',
        })
      }

      // 4. 액션 제안 추가
      if (response.suggested_actions && response.suggested_actions.length > 0) {
        responses.push({
          id: (Date.now() + 2).toString(),
          role: 'assistant',
          content: '🎯 추천 액션',
          timestamp: new Date(),
          type: 'action',
          suggestions: response.suggested_actions,
        })
      }

      // 5. 점수 미리보기 추가
      if (response.score_preview) {
        const status = (response.score_preview.alignment + response.score_preview.logic) / 2 >= 70 ? 'PASS' :
                       (response.score_preview.alignment + response.score_preview.logic) / 2 >= 50 ? 'NEED_FIX' : 'RESET'
        responses.push({
          id: (Date.now() + 3).toString(),
          role: 'system',
          content: `📊 현재 예상 점수: 정렬 ${response.score_preview.alignment}점, 논리 ${response.score_preview.logic}점 (${getStatusText(status)})`,
          timestamp: new Date(),
          type: 'text',
        })
      }

      setMessages(prev => [...prev, ...responses])

    } catch (error) {
      console.error('RAG Chat error:', error)
      // 에러 메시지 표시
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: '죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
        timestamp: new Date(),
        type: 'text',
      }])
    } finally {
      setIsTyping(false)
    }
  }

  // 액션 버튼 클릭 처리
  const handleActionClick = (action: string) => {
    if (action.includes('시장 규모 수치')) {
      setInputValue('목표 시장 규모는 약 500억원이며, 연평균 성장률은 15%입니다.')
    } else if (action.includes('리스크 추가')) {
      setInputValue('추가 리스크: 4) 규제 리스크 - 법률팀 사전 검토, 5) 기술 리스크 - 백업 솔루션 준비')
    } else if (action.includes('작성하기')) {
      const sectionName = action.replace('작성하기', '').replace(/[""]/g, '').trim()
      const section = currentTemplate.find(s => s.title.includes(sectionName))
      if (section) {
        setActiveSection(section.id)
        setInputValue(`${sectionName}에 대해 작성하고 싶어요: `)
      }
    } else if (action.includes('RAG 데이터')) {
      setShowRagModal(true)
    } else if (action.includes('점수 개선')) {
      // 점수 개선 팁 제공
      const score = calculateExpectedScore()
      let tips = '📈 점수 개선 팁:\n\n'

      if (score.alignment < 70) {
        tips += '• 정렬 점수 향상: 시장 분석, 경쟁사 분석, 핵심 가설을 더 구체화하세요\n'
      }
      if (score.logic < 70) {
        tips += '• 논리 점수 향상: 리스크 분석, 일정, KPI에 구체적 수치를 추가하세요\n'
      }
      tips += '• 키워드 활용: 각 섹션의 추천 키워드를 포함하면 점수가 향상됩니다'

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: tips,
        timestamp: new Date(),
        type: 'text',
      }])
    }
  }

  const handleSubmitReport = () => {
    const score = calculateExpectedScore()
    const filledSections = currentTemplate.filter(s => templateSections[s.id]?.trim()).length
    const totalSections = currentTemplate.length

    // 제출 확인 알림
    alert(`✅ 보고서가 제출되었습니다!

📊 최종 분석 결과:
- 전략 정렬: ${score.alignment}점
- 논리 완성도: ${score.logic}점
- 상태: ${score.status === 'PASS' ? '승인 가능' : score.status === 'NEED_FIX' ? '보완 필요' : '방향 재설정'}
- 작성 완료: ${filledSections}/${totalSections} 섹션

${approver.name}에게 상신되었습니다.`)

    // 제출 후 초기화 (선택적)
    // setTemplateSections({})
    // setActiveSection(null)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PASS': return 'bg-green-100 text-green-800'
      case 'NEED_FIX': return 'bg-yellow-100 text-yellow-800'
      case 'RESET': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PASS': return '승인 가능'
      case 'NEED_FIX': return '보완 필요'
      case 'RESET': return '방향 재설정'
      default: return status
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="container py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">AI Strategic Keeper</h1>
          <nav className="flex gap-4">
            <a href="/dashboard" className="text-primary-600 font-medium">대시보드</a>
            <a href="/reports" className="text-gray-600 hover:text-gray-900">보고서</a>
            <a href="/kpi" className="text-gray-600 hover:text-gray-900">KPI</a>
            <a href="/settings" className="text-gray-600 hover:text-gray-900">설정</a>
          </nav>
        </div>
      </header>

      <main className="container py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Selection */}
          <div className="lg:col-span-1 space-y-4">
            {/* User Selection */}
            <div className="card">
              <h3 className="text-sm font-medium text-gray-700 mb-3">작성자</h3>
              <select
                className="input text-sm"
                value={selectedUser?.id || ''}
                onChange={(e) => {
                  const user = mockUsers.find(u => u.id === e.target.value)
                  setSelectedUser(user || null)
                  setSelectedProject(null)
                  setMessages([])
                  setReportContent('')
                }}
              >
                <option value="">선택하세요</option>
                {mockUsers.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.team})
                  </option>
                ))}
              </select>
              {selectedUser && (
                <div className="mt-2 text-xs text-gray-500">
                  {selectedUser.team} · {selectedUser.position}
                </div>
              )}
            </div>

            {/* Project Selection */}
            <div className="card">
              <h3 className="text-sm font-medium text-gray-700 mb-3">프로젝트</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {filteredProjects.map(project => (
                  <button
                    key={project.id}
                    onClick={() => {
                      setSelectedProject(project)
                      setMessages([])
                      setReportContent('')
                      setTemplateSections({})
                    }}
                    disabled={!selectedUser}
                    className={`w-full text-left p-2 rounded-lg text-sm transition-all ${
                      selectedProject?.id === project.id
                        ? 'bg-primary-100 border-2 border-primary-500'
                        : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                    } ${!selectedUser ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <div className="font-medium text-gray-800">{project.name}</div>
                    <div className="text-xs text-gray-500">{project.description}</div>
                    {/* RAG 데이터 요약 표시 */}
                    {project.ragData && (
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-xs px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded">
                          계획 {project.ragData.planReports.length}
                        </span>
                        <span className="text-xs px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">
                          성과 {project.ragData.performanceReports.length}
                        </span>
                        <span className="text-xs px-1.5 py-0.5 bg-green-100 text-green-700 rounded">
                          KPI {project.ragData.kpiItems.length}
                        </span>
                      </div>
                    )}
                    {!project.ragData && (
                      <div className="mt-1.5">
                        <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">
                          신규 프로젝트
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* RAG Context Info - 선택된 프로젝트의 기존 데이터 */}
            {selectedProject?.ragData && (
              <div className="card bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-blue-800">📚 RAG 컨텍스트</h3>
                  <span className="text-xs text-blue-600">
                    최종 업데이트: {selectedProject.ragData.lastUpdated}
                  </span>
                </div>

                {/* 요약 통계 */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <button
                    onClick={() => { setShowRagModal(true); setRagModalTab('plans'); }}
                    className="text-center p-2 bg-white rounded-lg hover:bg-blue-50 transition-colors cursor-pointer border border-blue-100"
                  >
                    <div className="text-lg font-bold text-blue-600">
                      {selectedProject.ragData.planReports.length}
                    </div>
                    <div className="text-xs text-gray-600">계획보고서</div>
                  </button>
                  <button
                    onClick={() => { setShowRagModal(true); setRagModalTab('performance'); }}
                    className="text-center p-2 bg-white rounded-lg hover:bg-purple-50 transition-colors cursor-pointer border border-purple-100"
                  >
                    <div className="text-lg font-bold text-purple-600">
                      {selectedProject.ragData.performanceReports.length}
                    </div>
                    <div className="text-xs text-gray-600">성과보고서</div>
                  </button>
                  <button
                    onClick={() => { setShowRagModal(true); setRagModalTab('kpi'); }}
                    className="text-center p-2 bg-white rounded-lg hover:bg-green-50 transition-colors cursor-pointer border border-green-100"
                  >
                    <div className="text-lg font-bold text-green-600">
                      {selectedProject.ragData.kpiItems.length}
                    </div>
                    <div className="text-xs text-gray-600">KPI 항목</div>
                  </button>
                </div>

                {/* 최근 보고서 미리보기 */}
                <div className="space-y-1.5">
                  <div className="text-xs text-gray-500 font-medium">최근 보고서</div>
                  {[...selectedProject.ragData.planReports, ...selectedProject.ragData.performanceReports]
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 2)
                    .map(report => (
                      <div
                        key={report.id}
                        className="flex items-center justify-between p-1.5 bg-white rounded text-xs border border-gray-100"
                      >
                        <span className="truncate flex-1 text-gray-700">{report.title}</span>
                        <span className="text-gray-400 ml-2">{report.score}점</span>
                      </div>
                    ))}
                </div>

                <button
                  onClick={() => setShowRagModal(true)}
                  className="w-full mt-3 text-xs text-blue-600 hover:text-blue-800 font-medium"
                >
                  전체 컨텍스트 보기 →
                </button>
              </div>
            )}

            {/* Report Type */}
            <div className="card">
              <h3 className="text-sm font-medium text-gray-700 mb-3">보고서 유형</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setReportType('plan')}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                    reportType === 'plan'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  계획
                </button>
                <button
                  onClick={() => setReportType('performance')}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                    reportType === 'performance'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  성과
                </button>
              </div>
            </div>

            {/* Approver */}
            <div className="card">
              <h3 className="text-sm font-medium text-gray-700 mb-3">상신 대상</h3>
              <select
                className="input text-sm"
                value={approver.name}
                onChange={(e) => {
                  const app = mockApprovers.find(a => a.name === e.target.value)
                  if (app) setApprover(app)
                }}
              >
                {mockApprovers.map(app => (
                  <option key={app.name} value={app.name}>
                    {app.name}
                  </option>
                ))}
              </select>
              <div className="mt-1 text-xs text-gray-500">{approver.position}</div>
            </div>

            {/* Quick Stats */}
            <div className="card bg-gradient-to-br from-primary-50 to-blue-50">
              <h3 className="text-sm font-medium text-gray-700 mb-2">이번 주 현황</h3>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div>
                  <div className="text-2xl font-bold text-primary-600">3</div>
                  <div className="text-xs text-gray-500">제출</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">72%</div>
                  <div className="text-xs text-gray-500">평균 점수</div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Report Writing Area */}
          <div className="lg:col-span-3">
            <div className="card h-[calc(100vh-180px)] flex flex-col">
              {/* Header */}
              <div className="border-b pb-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {selectedProject ? selectedProject.name : '보고서 작성'}
                    </h2>
                    {selectedUser && selectedProject && (
                      <p className="text-sm text-gray-500">
                        {selectedUser.name} · {reportType === 'plan' ? '계획보고서' : '성과보고서'}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {/* 실시간 점수 미리보기 */}
                    {selectedUser && selectedProject && (
                      <div className="flex items-center gap-4 bg-gray-50 rounded-lg px-4 py-2">
                        <div className="text-center">
                          <div className="text-lg font-bold text-primary-600">{calculateExpectedScore().alignment}</div>
                          <div className="text-xs text-gray-500">정렬</div>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-bold text-blue-600">{calculateExpectedScore().logic}</div>
                          <div className="text-xs text-gray-500">논리</div>
                        </div>
                        <div className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusColor(calculateExpectedScore().status)}`}>
                          {getStatusText(calculateExpectedScore().status)}
                        </div>
                      </div>
                    )}
                    {selectedUser && selectedProject && (
                      <button
                        onClick={handleSubmitReport}
                        disabled={calculateExpectedScore().status === 'RESET'}
                        className="btn-primary py-2 px-4 disabled:opacity-50"
                      >
                        보고서 제출
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex-1 overflow-y-auto">
                {!selectedUser || !selectedProject ? (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <div className="text-center">
                      <div className="text-4xl mb-4">📝</div>
                      <p className="text-lg font-medium">보고서를 작성해 보세요</p>
                      <p className="text-sm mt-2">왼쪽에서 작성자와 프로젝트를 선택하세요</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* 보고서 템플릿 섹션들 */}
                    {currentTemplate.map((section, index) => {
                      const sectionContent = templateSections[section.id] || ''
                      const isActive = activeSection === section.id
                      const completion = calculateSectionCompletion()[section.id]
                      const score = calculateExpectedScore()

                      return (
                        <div
                          key={section.id}
                          className={`border rounded-xl transition-all ${
                            isActive
                              ? 'border-primary-400 shadow-md bg-white'
                              : sectionContent
                              ? 'border-green-200 bg-green-50/30'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          {/* 섹션 헤더 */}
                          <div
                            className="flex items-center justify-between p-4 cursor-pointer"
                            onClick={() => setActiveSection(isActive ? null : section.id)}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                                sectionContent
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-100 text-gray-600'
                              }`}>
                                {sectionContent ? '✓' : index + 1}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="font-medium text-gray-900">{section.title}</h3>
                                  {section.required && (
                                    <span className="text-xs text-red-500 font-medium">필수</span>
                                  )}
                                </div>
                                {!isActive && sectionContent && (
                                  <p className="text-sm text-gray-500 truncate max-w-md">
                                    {sectionContent.slice(0, 60)}...
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {score.sectionScores[section.id] > 0 && (
                                <span className="text-xs text-green-600 font-medium">
                                  +{score.sectionScores[section.id]}점
                                </span>
                              )}
                              <svg
                                className={`w-5 h-5 text-gray-400 transition-transform ${isActive ? 'rotate-180' : ''}`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </div>
                          </div>

                          {/* 섹션 내용 (확장 시) */}
                          {isActive && (
                            <div className="px-4 pb-4 space-y-3">
                              {/* 가이드 메시지 */}
                              <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-700">
                                {section.guide}
                              </div>

                              {/* 텍스트 입력 영역 */}
                              <textarea
                                value={sectionContent}
                                onChange={(e) => {
                                  setTemplateSections(prev => ({
                                    ...prev,
                                    [section.id]: e.target.value
                                  }))
                                }}
                                placeholder={section.placeholder}
                                className="w-full min-h-[120px] p-3 border border-gray-200 rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                              />

                              {/* 키워드 힌트 */}
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-gray-500">추천 키워드:</span>
                                {section.keywords.map(keyword => (
                                  <button
                                    key={keyword}
                                    onClick={() => {
                                      if (!sectionContent.includes(keyword)) {
                                        setTemplateSections(prev => ({
                                          ...prev,
                                          [section.id]: prev[section.id] ? `${prev[section.id]} ${keyword}` : keyword
                                        }))
                                      }
                                    }}
                                    className={`text-xs px-2 py-1 rounded-full transition-colors ${
                                      sectionContent.includes(keyword)
                                        ? 'bg-green-100 text-green-700'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                    }`}
                                  >
                                    {keyword}
                                    {sectionContent.includes(keyword) && ' ✓'}
                                  </button>
                                ))}
                              </div>

                              {/* AI 자동완성 버튼 */}
                              <div className="flex justify-end">
                                <button
                                  onClick={() => {
                                    // AI 자동완성 예시 (실제로는 RAG API 호출)
                                    const examples: Record<string, string> = {
                                      objective: `본 프로젝트는 ${selectedProject?.name}을(를) 통해 시장 점유율 확대와 매출 성장을 목표로 합니다. 현재 시장 환경의 변화와 고객 니즈의 다양화에 대응하기 위해 추진하게 되었습니다.`,
                                      hypothesis: `핵심 가설: 타겟 시장에 집중 투자할 경우, 6개월 내 신규 고객 30% 증가 및 매출 20% 성장이 예상됩니다.`,
                                      market: `목표 시장 규모는 약 500억원이며, 연평균 15%씩 성장 중입니다. TAM(전체시장)은 2,000억원, SAM(유효시장)은 800억원, SOM(점유가능시장)은 200억원으로 분석됩니다.`,
                                      competitor: `주요 경쟁사: A사(시장점유율 25%, 가격경쟁력 강점), B사(20%, 기술력 강점), C사(15%, 서비스 강점). 우리의 차별화 포인트는 통합 솔루션 제공과 빠른 고객 대응입니다.`,
                                      risk: `1. 시장 리스크: 경쟁 심화 → 대응: 차별화 전략 강화\n2. 운영 리스크: 인력 부족 → 대응: 단계적 채용 및 아웃소싱\n3. 재무 리스크: 예산 초과 → 대응: 마일스톤별 예산 집행 관리`,
                                      timeline: `1단계(1-2월): 시장 조사 및 전략 수립\n2단계(3-4월): 파일럿 프로그램 실행\n3단계(5-6월): 본격 확대 및 성과 측정`,
                                      kpi: `목표 KPI:\n- 신규 고객 확보: 100건 (달성률 목표 85%)\n- 매출 성장: 전년 대비 20% 증가\n- 고객 만족도: NPS 70점 이상`,
                                      summary: `${selectedProject?.name} 프로젝트의 핵심 성과: 목표 대비 달성률 85%를 기록했으며, 주요 KPI 대부분을 달성했습니다.`,
                                      achievement: `매출 목표 100억 대비 실적 85억 (달성률 85%)\n신규 고객 목표 500명 대비 실적 520명 (달성률 104%)\n고객 만족도 목표 80점 대비 실적 78점 (달성률 97.5%)`,
                                      success_factors: `성공 요인 분석:\n1. 타겟 고객 세분화를 통한 정확한 마케팅\n2. 경쟁사 대비 빠른 서비스 출시\n3. 팀 간 긴밀한 협업 체계 구축`,
                                      challenges: `미달 원인:\n- 고객 만족도 2% 미달: 초기 서비스 안정화 기간 중 일부 불만 발생\n- 개선 방안: CS 인력 확충 및 응대 매뉴얼 개선`,
                                      lessons: `교훈 및 시사점:\n1. 초기 고객 피드백의 중요성 재확인\n2. 크로스펑셔널 팀 협업의 효과성 입증\n3. 데이터 기반 의사결정의 가치`,
                                      next_steps: `향후 계획:\n1. Q2: 서비스 고도화 및 기능 확장\n2. Q3: 신규 시장 진출 (동남아)\n3. Q4: 연간 성과 평가 및 차년도 전략 수립`,
                                      comparison: `전년 동기 대비:\n- 매출: +22% 성장 (68억 → 85억)\n- 고객 수: +35% 증가 (380명 → 520명)\n- 시장 점유율: +3%p 상승 (12% → 15%)`
                                    }
                                    if (examples[section.id]) {
                                      setTemplateSections(prev => ({
                                        ...prev,
                                        [section.id]: examples[section.id]
                                      }))
                                    }
                                  }}
                                  className="text-sm px-3 py-1.5 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors flex items-center gap-1"
                                >
                                  <span>✨</span>
                                  AI 자동완성
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}

                    {/* 전체 미리보기 및 제출 영역 */}
                    <div className="mt-6 p-4 bg-gradient-to-r from-primary-50 to-blue-50 rounded-xl border border-primary-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">보고서 완성도</h3>
                          <p className="text-sm text-gray-600">
                            {currentTemplate.filter(s => templateSections[s.id]?.trim()).length} / {currentTemplate.length} 섹션 작성됨
                            {currentTemplate.filter(s => s.required && !templateSections[s.id]?.trim()).length > 0 && (
                              <span className="text-red-500 ml-2">
                                (필수 {currentTemplate.filter(s => s.required && !templateSections[s.id]?.trim()).length}개 미작성)
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-primary-600">{calculateExpectedScore().alignment}</div>
                            <div className="text-xs text-gray-500">정렬 점수</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-blue-600">{calculateExpectedScore().logic}</div>
                            <div className="text-xs text-gray-500">논리 점수</div>
                          </div>
                          <div className={`px-3 py-1.5 rounded-full text-sm font-medium ${getStatusColor(calculateExpectedScore().status)}`}>
                            {getStatusText(calculateExpectedScore().status)}
                          </div>
                        </div>
                      </div>

                      {/* 진행률 바 */}
                      <div className="mt-4">
                        <div className="flex gap-1">
                          {currentTemplate.map(section => (
                            <div
                              key={section.id}
                              className={`h-2 flex-1 rounded-full transition-colors ${
                                templateSections[section.id]?.trim()
                                  ? 'bg-green-500'
                                  : section.required
                                  ? 'bg-red-200'
                                  : 'bg-gray-200'
                              }`}
                              title={section.title}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input for RAG-based conversation */}
              {selectedUser && selectedProject && (
                <div className="border-t pt-4 mt-4">
                  <div className="flex gap-2 items-end">
                    <div className="flex-1 relative">
                      <textarea
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && e.shiftKey) {
                            e.preventDefault()
                            handleRAGChat()
                          }
                        }}
                        placeholder="AI에게 질문하거나 보고서 내용을 말씀해 주세요...&#10;(Shift + Enter로 전송)"
                        rows={2}
                        className="w-full p-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                      <div className="absolute bottom-2 right-2 text-xs text-gray-400">
                        Shift + Enter 전송
                      </div>
                    </div>
                    <button
                      onClick={handleRAGChat}
                      disabled={!inputValue.trim()}
                      className="btn-primary px-6 py-3 disabled:opacity-50"
                    >
                      전송
                    </button>
                  </div>
                  {/* 채팅 히스토리 표시 */}
                  {messages.length > 0 && (
                    <div className="mt-3 max-h-48 overflow-y-auto space-y-2 p-3 bg-gray-50 rounded-lg">
                      {messages.slice(-5).map((msg) => (
                        <div
                          key={msg.id}
                          className={`text-sm p-2 rounded-lg ${
                            msg.role === 'user'
                              ? 'bg-primary-100 text-primary-900 ml-8'
                              : msg.role === 'system'
                              ? 'bg-green-100 text-green-900'
                              : 'bg-white border text-gray-700 mr-8'
                          }`}
                        >
                          <div className="text-xs text-gray-500 mb-1">
                            {msg.role === 'user' ? '나' : msg.role === 'system' ? '시스템' : 'AI 어시스턴트'}
                          </div>
                          <div className="whitespace-pre-wrap">{msg.content}</div>
                          {msg.type === 'action' && msg.suggestions && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {msg.suggestions.map((action, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => handleActionClick(action)}
                                  className="text-xs px-2 py-1 bg-primary-600 text-white rounded hover:bg-primary-700"
                                >
                                  {action}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                      {isTyping && (
                        <div className="text-sm p-2 bg-white border rounded-lg mr-8">
                          <div className="flex gap-1">
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* RAG Context Modal */}
      {showRagModal && selectedProject?.ragData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[80vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">📚 RAG 컨텍스트</h2>
                  <p className="text-sm text-gray-500 mt-1">{selectedProject.name}</p>
                </div>
                <button
                  onClick={() => setShowRagModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Tab Navigation */}
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => setRagModalTab('plans')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    ragModalTab === 'plans'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  계획보고서 ({selectedProject.ragData.planReports.length})
                </button>
                <button
                  onClick={() => setRagModalTab('performance')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    ragModalTab === 'performance'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  성과보고서 ({selectedProject.ragData.performanceReports.length})
                </button>
                <button
                  onClick={() => setRagModalTab('kpi')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    ragModalTab === 'kpi'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  KPI 항목 ({selectedProject.ragData.kpiItems.length})
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* 계획보고서 탭 */}
              {ragModalTab === 'plans' && (
                <div className="space-y-3">
                  {selectedProject.ragData.planReports.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <div className="text-4xl mb-2">📄</div>
                      <p>등록된 계획보고서가 없습니다</p>
                    </div>
                  ) : (
                    selectedProject.ragData.planReports.map(report => (
                      <div
                        key={report.id}
                        className="p-4 border border-blue-100 rounded-xl hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{report.title}</h4>
                            <p className="text-sm text-gray-500 mt-1">작성일: {report.date}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="text-lg font-bold text-blue-600">{report.score}점</div>
                              <div className="text-xs text-gray-500">평가 점수</div>
                            </div>
                            <a
                              href={`/reports/${report.id}`}
                              className="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                            >
                              상세보기
                            </a>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                            RAG 학습 완료
                          </span>
                          <span className="text-xs text-gray-400">
                            AI가 이 보고서의 패턴을 참조합니다
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 성과보고서 탭 */}
              {ragModalTab === 'performance' && (
                <div className="space-y-3">
                  {selectedProject.ragData.performanceReports.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <div className="text-4xl mb-2">📊</div>
                      <p>등록된 성과보고서가 없습니다</p>
                    </div>
                  ) : (
                    selectedProject.ragData.performanceReports.map(report => (
                      <div
                        key={report.id}
                        className="p-4 border border-purple-100 rounded-xl hover:bg-purple-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{report.title}</h4>
                            <p className="text-sm text-gray-500 mt-1">작성일: {report.date}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="text-lg font-bold text-purple-600">{report.score}점</div>
                              <div className="text-xs text-gray-500">평가 점수</div>
                            </div>
                            <a
                              href={`/reports/${report.id}`}
                              className="px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors"
                            >
                              상세보기
                            </a>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full">
                            RAG 학습 완료
                          </span>
                          <span className="text-xs text-gray-400">
                            AI가 이 성과 데이터를 참조합니다
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* KPI 탭 */}
              {ragModalTab === 'kpi' && (
                <div className="space-y-3">
                  {selectedProject.ragData.kpiItems.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <div className="text-4xl mb-2">📈</div>
                      <p>등록된 KPI 항목이 없습니다</p>
                    </div>
                  ) : (
                    <>
                      <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-sm text-green-700">
                          💡 아래 KPI 항목들이 보고서 작성 시 AI 제안에 반영됩니다.
                        </p>
                      </div>
                      <div className="grid gap-3">
                        {selectedProject.ragData.kpiItems.map(kpi => {
                          const targetNum = parseFloat(kpi.target.replace(/[^0-9.]/g, ''))
                          const currentNum = parseFloat(kpi.current.replace(/[^0-9.]/g, ''))
                          const progress = targetNum > 0 ? (currentNum / targetNum) * 100 : 0

                          return (
                            <div
                              key={kpi.id}
                              className="p-4 border border-green-100 rounded-xl hover:bg-green-50 transition-colors"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-medium text-gray-900">{kpi.name}</h4>
                                <span className={`text-sm font-medium px-2 py-0.5 rounded-full ${
                                  progress >= 100 ? 'bg-green-100 text-green-700' :
                                  progress >= 70 ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-red-100 text-red-700'
                                }`}>
                                  {progress.toFixed(0)}% 달성
                                </span>
                              </div>
                              <div className="flex items-center gap-4 text-sm">
                                <div>
                                  <span className="text-gray-500">목표: </span>
                                  <span className="font-medium text-gray-900">{kpi.target}</span>
                                </div>
                                <div>
                                  <span className="text-gray-500">현재: </span>
                                  <span className="font-medium text-green-600">{kpi.current}</span>
                                </div>
                              </div>
                              {/* Progress Bar */}
                              <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    progress >= 100 ? 'bg-green-500' :
                                    progress >= 70 ? 'bg-yellow-500' :
                                    'bg-red-500'
                                  }`}
                                  style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t bg-gray-50 rounded-b-2xl">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  총 {selectedProject.ragData.planReports.length + selectedProject.ragData.performanceReports.length}개 보고서, {selectedProject.ragData.kpiItems.length}개 KPI가 RAG에 연동됨
                </div>
                <button
                  onClick={() => setShowRagModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
