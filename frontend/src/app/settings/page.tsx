'use client'

import { useState } from 'react'

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile')
  const [formData, setFormData] = useState({
    name: '홍길동',
    email: 'hong@example.com',
    team: '전략기획팀',
    role: 'reporter',
    notifications: {
      email: true,
      slack: false,
      browser: true,
    },
  })

  const tabs = [
    { id: 'profile', label: '프로필' },
    { id: 'notifications', label: '알림 설정' },
    { id: 'prompts', label: '프롬프트 관리' },
    { id: 'integrations', label: '연동 설정' },
    { id: 'billing', label: '요금제' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="container py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">AI Strategic Keeper</h1>
          <nav className="flex gap-4">
            <a href="/dashboard" className="text-gray-600 hover:text-gray-900">대시보드</a>
            <a href="/reports" className="text-gray-600 hover:text-gray-900">보고서</a>
            <a href="/kpi" className="text-gray-600 hover:text-gray-900">KPI</a>
            <a href="/settings" className="text-primary-600 font-medium">설정</a>
          </nav>
        </div>
      </header>

      <main className="container py-8">
        <h2 className="text-2xl font-bold mb-6">설정</h2>

        <div className="flex gap-6">
          {/* Sidebar */}
          <div className="w-48 flex-shrink-0">
            <nav className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-4 py-2 rounded-lg text-sm ${
                    activeTab === tab.id
                      ? 'bg-primary-50 text-primary-700 font-medium'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1">
            {activeTab === 'profile' && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">프로필 정보</h3>
                <div className="space-y-4">
                  <div>
                    <label className="label">이름</label>
                    <input
                      type="text"
                      className="input"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label">이메일</label>
                    <input
                      type="email"
                      className="input"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label">소속 팀</label>
                    <input type="text" className="input" value={formData.team} disabled />
                  </div>
                  <div>
                    <label className="label">역할</label>
                    <select className="input" value={formData.role} disabled>
                      <option value="reporter">보고자</option>
                      <option value="team_admin">팀 관리자</option>
                      <option value="org_admin">조직 관리자</option>
                    </select>
                  </div>
                  <button className="btn-primary py-2 px-4">저장</button>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">알림 설정</h3>
                <div className="space-y-4">
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={formData.notifications.email}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          notifications: { ...formData.notifications, email: e.target.checked },
                        })
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span>이메일 알림</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={formData.notifications.slack}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          notifications: { ...formData.notifications, slack: e.target.checked },
                        })
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span>Slack 알림</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={formData.notifications.browser}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          notifications: { ...formData.notifications, browser: e.target.checked },
                        })
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span>브라우저 알림</span>
                  </label>
                  <button className="btn-primary py-2 px-4">저장</button>
                </div>
              </div>
            )}

            {activeTab === 'prompts' && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">전사 프롬프트 관리</h3>
                <p className="text-gray-500 mb-4">조직 관리자만 편집할 수 있습니다.</p>
                <div className="space-y-4">
                  <div>
                    <label className="label">전략 가설 정의</label>
                    <textarea
                      className="input min-h-[100px]"
                      placeholder="모든 보고서는 명확한 전략 가설을 포함해야 합니다..."
                      disabled
                    />
                  </div>
                  <div>
                    <label className="label">필수 항목</label>
                    <div className="flex flex-wrap gap-2">
                      {['전략 가설', '성공 지표', '리스크 3종', '대안 시나리오'].map((item) => (
                        <span key={item} className="px-3 py-1 bg-gray-100 rounded-full text-sm">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="label">금지 패턴</label>
                    <div className="flex flex-wrap gap-2">
                      {['모호한 표현', '지표 없음', '단일 가설'].map((item) => (
                        <span key={item} className="px-3 py-1 bg-red-50 text-red-700 rounded-full text-sm">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'integrations' && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">외부 서비스 연동</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">Slack</h4>
                      <p className="text-sm text-gray-500">/keeper submit 명령어로 보고서 제출</p>
                    </div>
                    <button className="btn-secondary py-2 px-4">연결</button>
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">Notion</h4>
                      <p className="text-sm text-gray-500">페이지 상태 변경 시 자동 분석</p>
                    </div>
                    <button className="btn-secondary py-2 px-4">연결</button>
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">Jira</h4>
                      <p className="text-sm text-gray-500">태스크 자동 생성</p>
                    </div>
                    <button className="btn-secondary py-2 px-4">연결</button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'billing' && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">요금제</h3>
                <div className="mb-6 p-4 bg-primary-50 rounded-lg">
                  <p className="text-sm text-primary-700">현재 플랜: <strong>Free</strong></p>
                  <p className="text-sm text-primary-600">주 2회 보고서 분석 가능</p>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="border rounded-lg p-4">
                    <h4 className="font-semibold">Free</h4>
                    <p className="text-2xl font-bold my-2">무료</p>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>주 2회 분석</li>
                      <li>기본 대시보드</li>
                    </ul>
                  </div>
                  <div className="border-2 border-primary-500 rounded-lg p-4">
                    <h4 className="font-semibold text-primary-600">Team</h4>
                    <p className="text-2xl font-bold my-2">₩50,000<span className="text-sm font-normal">/월</span></p>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>무제한 분석</li>
                      <li>태스크 자동 생성</li>
                      <li>팀 대시보드</li>
                    </ul>
                    <button className="btn-primary w-full mt-4 py-2">업그레이드</button>
                  </div>
                  <div className="border rounded-lg p-4">
                    <h4 className="font-semibold">Enterprise</h4>
                    <p className="text-2xl font-bold my-2">문의</p>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>전사 프롬프트</li>
                      <li>SSO/LDAP</li>
                      <li>전용 지원</li>
                    </ul>
                    <button className="btn-secondary w-full mt-4 py-2">문의하기</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}