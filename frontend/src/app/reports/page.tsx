'use client'

import { useState } from 'react'

// 보고서 타입: 계획보고서, 성과보고서
type ReportType = 'plan' | 'performance'

interface Report {
  id: string
  title: string
  type: ReportType // 계획보고서 or 성과보고서
  status: string
  alignment_score: number
  logic_score: number
  created_at: string
  submission_count: number
  // 필수 정보
  author: {
    name: string
    team: string
  }
  approver: {
    name: string
    position: string
  }
  // KPI 변화 추적
  score_history: {
    alignment: number[]  // 각 제출 시점의 정렬 점수
    logic: number[]      // 각 제출 시점의 논리 점수
  }
}

const mockReports: Report[] = [
  {
    id: '1',
    title: '2024 Q1 시장 진출 전략',
    type: 'plan',
    status: 'PASS',
    alignment_score: 85,
    logic_score: 82,
    created_at: '2024-01-15',
    submission_count: 2,
    author: { name: '김철수', team: '전략기획팀' },
    approver: { name: '박영희 팀장', position: '전략기획팀장' },
    score_history: { alignment: [58, 85], logic: [55, 82] },
  },
  {
    id: '2',
    title: '신규 제품 런칭 계획',
    type: 'plan',
    status: 'NEED_FIX',
    alignment_score: 62,
    logic_score: 58,
    created_at: '2024-01-14',
    submission_count: 1,
    author: { name: '이지은', team: '제품개발팀' },
    approver: { name: '최동훈 상무', position: '제품본부장' },
    score_history: { alignment: [62], logic: [58] },
  },
  {
    id: '3',
    title: '2023 Q4 마케팅 캠페인 성과',
    type: 'performance',
    status: 'PASS',
    alignment_score: 88,
    logic_score: 90,
    created_at: '2024-01-13',
    submission_count: 1,
    author: { name: '정수민', team: '마케팅팀' },
    approver: { name: '김영수 팀장', position: '마케팅팀장' },
    score_history: { alignment: [88], logic: [90] },
  },
  {
    id: '4',
    title: '고객 이탈 방지 프로그램',
    type: 'plan',
    status: 'RESET',
    alignment_score: 35,
    logic_score: 42,
    created_at: '2024-01-13',
    submission_count: 3,
    author: { name: '한미영', team: 'CX팀' },
    approver: { name: '이준호 이사', position: '고객경험본부장' },
    score_history: { alignment: [28, 32, 35], logic: [30, 38, 42] },
  },
  {
    id: '5',
    title: '2023 하반기 영업 실적 보고',
    type: 'performance',
    status: 'PASS',
    alignment_score: 78,
    logic_score: 80,
    created_at: '2024-01-12',
    submission_count: 1,
    author: { name: '오민석', team: '영업1팀' },
    approver: { name: '강지훈 본부장', position: '영업본부장' },
    score_history: { alignment: [78], logic: [80] },
  },
  {
    id: '6',
    title: '운영 효율화 제안',
    type: 'plan',
    status: 'NEED_FIX',
    alignment_score: 65,
    logic_score: 70,
    created_at: '2024-01-11',
    submission_count: 2,
    author: { name: '박서연', team: '운영팀' },
    approver: { name: '김태호 팀장', position: '운영팀장' },
    score_history: { alignment: [45, 65], logic: [52, 70] },
  },
]

// KPI 변화 계산 헬퍼 함수
const getScoreChange = (history: number[]) => {
  if (history.length < 2) return null
  const first = history[0]
  const last = history[history.length - 1]
  return last - first
}

const getScoreChangeDisplay = (change: number | null) => {
  if (change === null) return <span className="text-gray-400">-</span>
  if (change > 0) {
    return <span className="text-green-600 font-medium">+{change}</span>
  }
  if (change < 0) {
    return <span className="text-red-600 font-medium">{change}</span>
  }
  return <span className="text-gray-500">0</span>
}

export default function ReportsPage() {
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all')

  const filteredReports = mockReports.filter((report) => {
    const statusMatch = statusFilter === 'all' || report.status === statusFilter
    const typeMatch = typeFilter === 'all' || report.type === typeFilter
    return statusMatch && typeMatch
  })

  const getTypeBadge = (type: ReportType) => {
    switch (type) {
      case 'plan':
        return <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-700">계획</span>
      case 'performance':
        return <span className="px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-700">성과</span>
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PASS':
        return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">승인</span>
      case 'NEED_FIX':
        return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-700">보완필요</span>
      case 'RESET':
        return <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700">재설정</span>
      default:
        return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">{status}</span>
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="container py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">AI Strategic Keeper</h1>
          <nav className="flex gap-4">
            <a href="/dashboard" className="text-gray-600 hover:text-gray-900">대시보드</a>
            <a href="/reports" className="text-primary-600 font-medium">보고서</a>
            <a href="/kpi" className="text-gray-600 hover:text-gray-900">KPI</a>
            <a href="/settings" className="text-gray-600 hover:text-gray-900">설정</a>
          </nav>
        </div>
      </header>

      <main className="container py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">내 보고서</h2>
          <a href="/dashboard" className="btn-primary py-2 px-4">
            새 보고서 작성
          </a>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          {/* 보고서 유형 필터 */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">유형:</span>
            {[
              { value: 'all', label: '전체' },
              { value: 'plan', label: '계획보고서' },
              { value: 'performance', label: '성과보고서' },
            ].map((f) => (
              <button
                key={f.value}
                onClick={() => setTypeFilter(f.value as 'all' | ReportType)}
                className={`px-3 py-1.5 rounded-lg text-sm ${
                  typeFilter === f.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* 상태 필터 */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">상태:</span>
            {[
              { value: 'all', label: '전체' },
              { value: 'PASS', label: '승인' },
              { value: 'NEED_FIX', label: '보완필요' },
              { value: 'RESET', label: '재설정' },
            ].map((f) => (
              <button
                key={f.value}
                onClick={() => setStatusFilter(f.value)}
                className={`px-3 py-1.5 rounded-lg text-sm ${
                  statusFilter === f.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reports Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  유형
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  제목
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  작성자 / 소속
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  상신 대상
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  상태
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  정렬 / 논리
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  개선 횟수
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  KPI 변화
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  작성일
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredReports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50 cursor-pointer">
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getTypeBadge(report.type)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{report.title}</div>
                    <div className="text-xs text-gray-500">제출 {report.submission_count}회</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{report.author.name}</div>
                    <div className="text-xs text-gray-500">{report.author.team}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{report.approver.name}</div>
                    <div className="text-xs text-gray-500">{report.approver.position}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(report.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-primary-600 font-medium">{report.alignment_score}</span>
                      <span className="text-gray-400">/</span>
                      <span className="text-sm text-gray-600">{report.logic_score}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-medium text-gray-900">{report.submission_count}회</span>
                      {report.submission_count > 1 && (
                        <span className="text-xs text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                          AI 개선
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-gray-500 w-8">정렬</span>
                        {report.score_history.alignment.length > 1 ? (
                          <span className="text-gray-400">
                            {report.score_history.alignment[0]}→{report.score_history.alignment[report.score_history.alignment.length - 1]}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                        {getScoreChangeDisplay(getScoreChange(report.score_history.alignment))}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-gray-500 w-8">논리</span>
                        {report.score_history.logic.length > 1 ? (
                          <span className="text-gray-400">
                            {report.score_history.logic[0]}→{report.score_history.logic[report.score_history.logic.length - 1]}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                        {getScoreChangeDisplay(getScoreChange(report.score_history.logic))}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {report.created_at}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredReports.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            해당 조건의 보고서가 없습니다.
          </div>
        )}
      </main>
    </div>
  )
}