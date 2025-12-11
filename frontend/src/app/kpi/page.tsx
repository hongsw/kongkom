'use client'

import { useState } from 'react'

// 기간 타입
type Period = 'week' | 'month' | 'quarter' | 'year'

// KPI 메트릭스 데이터
interface KPIMetrics {
  totalReports: number
  passRate: number
  avgAlignmentScore: number
  avgLogicScore: number
  avgImprovementCycles: number
  totalScoreImprovement: number
}

// 팀별 성과
interface TeamPerformance {
  team: string
  reports: number
  passRate: number
  avgAlignment: number
  avgLogic: number
  totalImprovement: number
  topContributor: string
}

// 개인별 성과
interface PersonPerformance {
  name: string
  team: string
  reports: number
  passRate: number
  avgAlignment: number
  avgLogic: number
  totalImprovement: number
}

// 효과적인 액션
interface EffectiveAction {
  action: string
  category: string
  frequency: number
  avgScoreBoost: number
  successRate: number
}

// 트렌드 데이터
interface TrendData {
  period: string
  alignment: number
  logic: number
  passRate: number
}

// Mock 데이터
const mockKPIMetrics: KPIMetrics = {
  totalReports: 156,
  passRate: 72,
  avgAlignmentScore: 74,
  avgLogicScore: 71,
  avgImprovementCycles: 1.8,
  totalScoreImprovement: 2340,
}

const mockTeamPerformance: TeamPerformance[] = [
  { team: '전략기획팀', reports: 42, passRate: 85, avgAlignment: 82, avgLogic: 79, totalImprovement: 680, topContributor: '김철수' },
  { team: '마케팅팀', reports: 38, passRate: 78, avgAlignment: 76, avgLogic: 74, totalImprovement: 520, topContributor: '정수민' },
  { team: '제품개발팀', reports: 31, passRate: 68, avgAlignment: 71, avgLogic: 69, totalImprovement: 410, topContributor: '이지은' },
  { team: '영업1팀', reports: 28, passRate: 75, avgAlignment: 78, avgLogic: 80, totalImprovement: 380, topContributor: '오민석' },
  { team: 'CX팀', reports: 17, passRate: 58, avgAlignment: 62, avgLogic: 65, totalImprovement: 350, topContributor: '한미영' },
]

const mockPersonPerformance: PersonPerformance[] = [
  { name: '김철수', team: '전략기획팀', reports: 18, passRate: 89, avgAlignment: 85, avgLogic: 82, totalImprovement: 320 },
  { name: '정수민', team: '마케팅팀', reports: 15, passRate: 87, avgAlignment: 84, avgLogic: 81, totalImprovement: 280 },
  { name: '오민석', team: '영업1팀', reports: 14, passRate: 85, avgAlignment: 82, avgLogic: 84, totalImprovement: 260 },
  { name: '박영희', team: '전략기획팀', reports: 12, passRate: 83, avgAlignment: 80, avgLogic: 78, totalImprovement: 240 },
  { name: '이지은', team: '제품개발팀', reports: 11, passRate: 72, avgAlignment: 75, avgLogic: 73, totalImprovement: 220 },
  { name: '박서연', team: '운영팀', reports: 10, passRate: 70, avgAlignment: 72, avgLogic: 74, totalImprovement: 200 },
  { name: '한미영', team: 'CX팀', reports: 9, passRate: 55, avgAlignment: 58, avgLogic: 62, totalImprovement: 180 },
]

const mockEffectiveActions: EffectiveAction[] = [
  { action: '경쟁사 분석 추가', category: '시장분석', frequency: 45, avgScoreBoost: 18, successRate: 92 },
  { action: '리스크 3종 명시', category: '리스크관리', frequency: 38, avgScoreBoost: 15, successRate: 88 },
  { action: '성과지표 수치화', category: 'KPI설정', frequency: 52, avgScoreBoost: 14, successRate: 85 },
  { action: '가설 명확화', category: '전략기획', frequency: 41, avgScoreBoost: 12, successRate: 82 },
  { action: '대안 시나리오 추가', category: '리스크관리', frequency: 29, avgScoreBoost: 11, successRate: 79 },
  { action: '실행 일정 구체화', category: '실행계획', frequency: 33, avgScoreBoost: 10, successRate: 76 },
  { action: '예산 근거 보강', category: '재무분석', frequency: 27, avgScoreBoost: 9, successRate: 74 },
]

const mockTrendData: TrendData[] = [
  { period: '1월 1주', alignment: 65, logic: 62, passRate: 55 },
  { period: '1월 2주', alignment: 68, logic: 65, passRate: 60 },
  { period: '1월 3주', alignment: 71, logic: 68, passRate: 65 },
  { period: '1월 4주', alignment: 74, logic: 71, passRate: 72 },
  { period: '2월 1주', alignment: 76, logic: 73, passRate: 75 },
  { period: '2월 2주', alignment: 78, logic: 75, passRate: 78 },
]

export default function KPIDashboardPage() {
  const [period, setPeriod] = useState<Period>('month')
  const [activeTab, setActiveTab] = useState<'overview' | 'teams' | 'people' | 'actions'>('overview')

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-100'
    if (score >= 60) return 'bg-yellow-100'
    return 'bg-red-100'
  }

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <span className="px-2 py-1 text-xs font-bold rounded-full bg-yellow-400 text-yellow-900">🥇 1위</span>
    if (rank === 2) return <span className="px-2 py-1 text-xs font-bold rounded-full bg-gray-300 text-gray-800">🥈 2위</span>
    if (rank === 3) return <span className="px-2 py-1 text-xs font-bold rounded-full bg-amber-600 text-white">🥉 3위</span>
    return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-600">{rank}위</span>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="container py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">AI Strategic Keeper</h1>
          <nav className="flex gap-4">
            <a href="/dashboard" className="text-gray-600 hover:text-gray-900">대시보드</a>
            <a href="/reports" className="text-gray-600 hover:text-gray-900">보고서</a>
            <a href="/kpi" className="text-primary-600 font-medium">KPI</a>
            <a href="/settings" className="text-gray-600 hover:text-gray-900">설정</a>
          </nav>
        </div>
      </header>

      <main className="container py-8">
        {/* Page Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold">KPI 대시보드</h2>
            <p className="text-gray-500 mt-1">전략 정렬 성과 및 기여도 분석</p>
          </div>
          <div className="flex gap-2">
            {[
              { value: 'week', label: '주간' },
              { value: 'month', label: '월간' },
              { value: 'quarter', label: '분기' },
              { value: 'year', label: '연간' },
            ].map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value as Period)}
                className={`px-4 py-2 rounded-lg text-sm ${
                  period === p.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">총 보고서</p>
            <p className="text-2xl font-bold text-gray-900">{mockKPIMetrics.totalReports}</p>
            <p className="text-xs text-green-600 mt-1">+12% 전월대비</p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">승인율</p>
            <p className={`text-2xl font-bold ${getScoreColor(mockKPIMetrics.passRate)}`}>{mockKPIMetrics.passRate}%</p>
            <p className="text-xs text-green-600 mt-1">+8% 전월대비</p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">평균 정렬 점수</p>
            <p className={`text-2xl font-bold ${getScoreColor(mockKPIMetrics.avgAlignmentScore)}`}>{mockKPIMetrics.avgAlignmentScore}</p>
            <p className="text-xs text-green-600 mt-1">+5 전월대비</p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">평균 논리 점수</p>
            <p className={`text-2xl font-bold ${getScoreColor(mockKPIMetrics.avgLogicScore)}`}>{mockKPIMetrics.avgLogicScore}</p>
            <p className="text-xs text-green-600 mt-1">+4 전월대비</p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">평균 개선 횟수</p>
            <p className="text-2xl font-bold text-primary-600">{mockKPIMetrics.avgImprovementCycles}회</p>
            <p className="text-xs text-gray-500 mt-1">AI 기반 반복 개선</p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">총 점수 향상</p>
            <p className="text-2xl font-bold text-green-600">+{mockKPIMetrics.totalScoreImprovement}</p>
            <p className="text-xs text-gray-500 mt-1">누적 개선 효과</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1 mb-6 border-b">
          {[
            { id: 'overview', label: '개요' },
            { id: 'teams', label: '팀별 성과' },
            { id: 'people', label: '개인별 기여' },
            { id: 'actions', label: '효과적인 액션' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px ${
                activeTab === tab.id
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Trend Chart (Simplified) */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">점수 트렌드</h3>
              <div className="space-y-4">
                {mockTrendData.map((data, idx) => (
                  <div key={idx} className="flex items-center gap-4">
                    <span className="text-sm text-gray-500 w-20">{data.period}</span>
                    <div className="flex-1 flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 rounded-full h-3">
                        <div
                          className="bg-primary-500 h-3 rounded-full"
                          style={{ width: `${data.alignment}%` }}
                        />
                      </div>
                      <span className="text-xs text-primary-600 w-8">{data.alignment}</span>
                    </div>
                    <div className="flex-1 flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 rounded-full h-3">
                        <div
                          className="bg-blue-500 h-3 rounded-full"
                          style={{ width: `${data.logic}%` }}
                        />
                      </div>
                      <span className="text-xs text-blue-600 w-8">{data.logic}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-center gap-6 mt-4 pt-4 border-t">
                <span className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 bg-primary-500 rounded-full"></span> 정렬 점수
                </span>
                <span className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 bg-blue-500 rounded-full"></span> 논리 점수
                </span>
              </div>
            </div>

            {/* Top 3 Teams */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">상위 팀 (점수 향상 기준)</h3>
              <div className="space-y-3">
                {mockTeamPerformance.slice(0, 3).map((team, idx) => (
                  <div key={team.team} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {getRankBadge(idx + 1)}
                      <div>
                        <p className="font-medium">{team.team}</p>
                        <p className="text-xs text-gray-500">MVP: {team.topContributor}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">+{team.totalImprovement}</p>
                      <p className="text-xs text-gray-500">승인율 {team.passRate}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top 3 Contributors */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">상위 기여자</h3>
              <div className="space-y-3">
                {mockPersonPerformance.slice(0, 3).map((person, idx) => (
                  <div key={person.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {getRankBadge(idx + 1)}
                      <div>
                        <p className="font-medium">{person.name}</p>
                        <p className="text-xs text-gray-500">{person.team}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">+{person.totalImprovement}</p>
                      <p className="text-xs text-gray-500">{person.reports}건 / 승인 {person.passRate}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Actions */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">가장 효과적인 액션</h3>
              <div className="space-y-3">
                {mockEffectiveActions.slice(0, 3).map((action, idx) => (
                  <div key={action.action} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {getRankBadge(idx + 1)}
                      <div>
                        <p className="font-medium">{action.action}</p>
                        <p className="text-xs text-gray-500">{action.category} · {action.frequency}회 사용</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-primary-600">+{action.avgScoreBoost}</p>
                      <p className="text-xs text-gray-500">성공률 {action.successRate}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'teams' && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">팀별 상세 성과</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">순위</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">팀</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">보고서</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">승인율</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">평균 정렬</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">평균 논리</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">총 개선</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">MVP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {mockTeamPerformance.map((team, idx) => (
                    <tr key={team.team} className="hover:bg-gray-50">
                      <td className="px-4 py-3">{getRankBadge(idx + 1)}</td>
                      <td className="px-4 py-3 font-medium">{team.team}</td>
                      <td className="px-4 py-3">{team.reports}건</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs ${getScoreBgColor(team.passRate)} ${getScoreColor(team.passRate)}`}>
                          {team.passRate}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={getScoreColor(team.avgAlignment)}>{team.avgAlignment}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={getScoreColor(team.avgLogic)}>{team.avgLogic}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-green-600 font-medium">+{team.totalImprovement}</span>
                      </td>
                      <td className="px-4 py-3 text-primary-600">{team.topContributor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'people' && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">개인별 기여도 랭킹</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">순위</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">이름</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">소속</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">보고서</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">승인율</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">평균 정렬</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">평균 논리</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">총 개선</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {mockPersonPerformance.map((person, idx) => (
                    <tr key={person.name} className="hover:bg-gray-50">
                      <td className="px-4 py-3">{getRankBadge(idx + 1)}</td>
                      <td className="px-4 py-3 font-medium">{person.name}</td>
                      <td className="px-4 py-3 text-gray-500">{person.team}</td>
                      <td className="px-4 py-3">{person.reports}건</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs ${getScoreBgColor(person.passRate)} ${getScoreColor(person.passRate)}`}>
                          {person.passRate}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={getScoreColor(person.avgAlignment)}>{person.avgAlignment}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={getScoreColor(person.avgLogic)}>{person.avgLogic}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-green-600 font-medium">+{person.totalImprovement}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'actions' && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">효과적인 개선 액션 분석</h3>
            <p className="text-gray-500 text-sm mb-4">AI가 추천한 액션 중 가장 효과가 좋았던 항목들입니다.</p>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">순위</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">액션</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">카테고리</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">사용 빈도</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">평균 점수 향상</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">성공률</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {mockEffectiveActions.map((action, idx) => (
                    <tr key={action.action} className="hover:bg-gray-50">
                      <td className="px-4 py-3">{getRankBadge(idx + 1)}</td>
                      <td className="px-4 py-3 font-medium">{action.action}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-700">
                          {action.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">{action.frequency}회</td>
                      <td className="px-4 py-3">
                        <span className="text-green-600 font-bold">+{action.avgScoreBoost}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-green-500 h-2 rounded-full"
                              style={{ width: `${action.successRate}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600">{action.successRate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Action Insights */}
            <div className="mt-6 p-4 bg-primary-50 rounded-lg">
              <h4 className="font-medium text-primary-800 mb-2">💡 인사이트</h4>
              <ul className="text-sm text-primary-700 space-y-1">
                <li>• <strong>경쟁사 분석 추가</strong>가 가장 높은 점수 향상(+18)을 보여줍니다.</li>
                <li>• <strong>리스크관리</strong> 카테고리 액션들이 전반적으로 높은 성공률을 기록합니다.</li>
                <li>• <strong>성과지표 수치화</strong>는 가장 많이 사용되며 안정적인 개선 효과를 보입니다.</li>
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
