'use client'

import { useState, useEffect } from 'react'
import {
  WritingSuggestion,
  EnhancedText,
  generateRAGSuggestions,
  enhanceText,
  mockRAGContext,
} from '@/lib/rag-context'

interface AIWritingAssistantProps {
  content: string
  reportType: 'plan' | 'performance'
  teamName: string
  onApplySuggestion: (enhancedContent: string) => void
  onClose: () => void
}

export default function AIWritingAssistant({
  content,
  reportType,
  teamName,
  onApplySuggestion,
  onClose,
}: AIWritingAssistantProps) {
  const [suggestions, setSuggestions] = useState<WritingSuggestion[]>([])
  const [enhancedText, setEnhancedText] = useState<EnhancedText | null>(null)
  const [activeTab, setActiveTab] = useState<'suggestions' | 'enhanced' | 'context'>('suggestions')
  const [loading, setLoading] = useState(false)
  const [selectedSuggestions, setSelectedSuggestions] = useState<Set<number>>(new Set())

  useEffect(() => {
    if (content.trim()) {
      setLoading(true)
      // Simulate API delay
      setTimeout(() => {
        const newSuggestions = generateRAGSuggestions(content, reportType, teamName, mockRAGContext)
        setSuggestions(newSuggestions)
        setLoading(false)
      }, 500)
    }
  }, [content, reportType, teamName])

  const handleEnhance = () => {
    setLoading(true)
    setTimeout(() => {
      const result = enhanceText(content, reportType, teamName, mockRAGContext)
      setEnhancedText(result)
      setActiveTab('enhanced')
      setLoading(false)
    }, 800)
  }

  const handleApplyEnhanced = () => {
    if (enhancedText) {
      onApplySuggestion(enhancedText.enhanced)
    }
  }

  const toggleSuggestion = (index: number) => {
    const newSelected = new Set(selectedSuggestions)
    if (newSelected.has(index)) {
      newSelected.delete(index)
    } else {
      newSelected.add(index)
    }
    setSelectedSuggestions(newSelected)
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      '시장분석': 'bg-blue-100 text-blue-700',
      '리스크관리': 'bg-red-100 text-red-700',
      '경쟁분석': 'bg-purple-100 text-purple-700',
      '전략기획': 'bg-green-100 text-green-700',
      'KPI설정': 'bg-yellow-100 text-yellow-700',
      '성과분석': 'bg-orange-100 text-orange-700',
      '용어활용': 'bg-gray-100 text-gray-700',
      '표현개선': 'bg-indigo-100 text-indigo-700',
    }
    return colors[category] || 'bg-gray-100 text-gray-700'
  }

  const getTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      add: '➕',
      improve: '✨',
      clarify: '🔍',
      data: '📊',
    }
    return icons[type] || '💡'
  }

  const team = mockRAGContext.teams.find(t => t.teamName === teamName)
  const relatedProjects = mockRAGContext.projects.filter(p => p.team === teamName)
  const relatedReports = mockRAGContext.pastReports.filter(r => r.team === teamName)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold">AI 작성 도우미</h2>
            <p className="text-sm text-primary-100">RAG 기반 보고서 개선 제안</p>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white text-2xl">
            ×
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b flex">
          {[
            { id: 'suggestions', label: '개선 제안', count: suggestions.length },
            { id: 'enhanced', label: 'AI 개선본' },
            { id: 'context', label: '참조 컨텍스트' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-6 py-3 text-sm font-medium border-b-2 -mb-px ${
                activeTab === tab.id
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-primary-100 text-primary-700">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              <span className="ml-3 text-gray-600">AI가 분석 중입니다...</span>
            </div>
          )}

          {!loading && activeTab === 'suggestions' && (
            <div className="space-y-4">
              {suggestions.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>보고서 내용을 입력하면 AI가 개선 제안을 드립니다.</p>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-sm text-gray-600">
                      {suggestions.length}개의 개선 제안이 있습니다.
                    </p>
                    <button
                      onClick={handleEnhance}
                      className="btn-primary py-2 px-4 text-sm"
                    >
                      AI 자동 개선하기
                    </button>
                  </div>

                  {suggestions.map((suggestion, idx) => (
                    <div
                      key={idx}
                      className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        selectedSuggestions.has(idx)
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => toggleSuggestion(idx)}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-xl">{getTypeIcon(suggestion.type)}</span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`px-2 py-0.5 text-xs rounded-full ${getCategoryColor(suggestion.category)}`}>
                              {suggestion.category}
                            </span>
                            <span className="text-xs text-gray-400">
                              신뢰도 {Math.round(suggestion.confidence * 100)}%
                            </span>
                          </div>
                          <p className="text-sm text-gray-800 mb-2">{suggestion.suggestion}</p>
                          <p className="text-xs text-gray-500">
                            💡 {suggestion.reason}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            출처: {suggestion.source}
                          </p>
                        </div>
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          selectedSuggestions.has(idx)
                            ? 'border-primary-500 bg-primary-500 text-white'
                            : 'border-gray-300'
                        }`}>
                          {selectedSuggestions.has(idx) && '✓'}
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {!loading && activeTab === 'enhanced' && (
            <div className="space-y-4">
              {!enhancedText ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">AI가 보고서를 자동으로 개선합니다.</p>
                  <button
                    onClick={handleEnhance}
                    className="btn-primary py-2 px-6"
                  >
                    AI 개선 시작
                  </button>
                </div>
              ) : (
                <>
                  {/* Score Impact Preview */}
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                    <h4 className="font-medium text-green-800 mb-2">예상 점수 향상</h4>
                    <div className="flex gap-6">
                      <div>
                        <span className="text-sm text-green-600">정렬 점수</span>
                        <span className="text-lg font-bold text-green-700 ml-2">
                          +{enhancedText.estimatedScoreImpact.alignment}
                        </span>
                      </div>
                      <div>
                        <span className="text-sm text-green-600">논리 점수</span>
                        <span className="text-lg font-bold text-green-700 ml-2">
                          +{enhancedText.estimatedScoreImpact.logic}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Changes List */}
                  <div className="mb-4">
                    <h4 className="font-medium text-gray-800 mb-2">적용된 변경사항</h4>
                    <div className="space-y-2">
                      {enhancedText.changes.map((change, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-sm">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            change.type === 'added' ? 'bg-green-100 text-green-700' :
                            change.type === 'modified' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {change.type === 'added' ? '추가' : change.type === 'modified' ? '수정' : '재구성'}
                          </span>
                          <span className="text-gray-600">{change.description}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Enhanced Content */}
                  <div className="border rounded-lg">
                    <div className="bg-gray-50 px-4 py-2 border-b">
                      <span className="text-sm font-medium text-gray-700">AI 개선본</span>
                    </div>
                    <div className="p-4">
                      <pre className="whitespace-pre-wrap text-sm text-gray-800 font-sans">
                        {enhancedText.enhanced}
                      </pre>
                    </div>
                  </div>

                  {/* Apply Button */}
                  <div className="flex justify-end gap-3 mt-4">
                    <button
                      onClick={() => setEnhancedText(null)}
                      className="btn-secondary py-2 px-4"
                    >
                      다시 생성
                    </button>
                    <button
                      onClick={handleApplyEnhanced}
                      className="btn-primary py-2 px-6"
                    >
                      개선본 적용하기
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {!loading && activeTab === 'context' && (
            <div className="space-y-6">
              {/* Team Context */}
              {team && (
                <div className="border rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                    <span className="text-xl">👥</span> {team.teamName} 컨텍스트
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 mb-1">팀원</p>
                      <p className="text-gray-800">{team.members.join(', ')}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 mb-1">진행 프로젝트</p>
                      <p className="text-gray-800">{team.recentProjects.join(', ')}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-gray-500 mb-1">핵심 지표</p>
                      <div className="flex gap-4">
                        {Object.entries(team.keyMetrics).map(([key, value]) => (
                          <span key={key} className="px-2 py-1 bg-gray-100 rounded text-xs">
                            {key}: <strong>{value}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <p className="text-gray-500 mb-1">성공 패턴</p>
                      <ul className="text-xs text-gray-600 space-y-1">
                        {team.successfulPatterns.map((pattern, idx) => (
                          <li key={idx}>• {pattern}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Related Projects */}
              {relatedProjects.length > 0 && (
                <div className="border rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                    <span className="text-xl">📁</span> 관련 프로젝트
                  </h4>
                  <div className="space-y-3">
                    {relatedProjects.map((project) => (
                      <div key={project.id} className="bg-gray-50 rounded p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-medium text-sm">{project.name}</span>
                          <span className={`px-2 py-0.5 text-xs rounded ${
                            project.status === 'active' ? 'bg-green-100 text-green-700' :
                            project.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {project.status === 'active' ? '진행중' : project.status === 'completed' ? '완료' : '계획'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">목표: {project.objectives.join(', ')}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Reports */}
              {relatedReports.length > 0 && (
                <div className="border rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                    <span className="text-xl">📄</span> 참조 보고서
                  </h4>
                  <div className="space-y-3">
                    {relatedReports.map((report) => (
                      <div key={report.id} className="bg-gray-50 rounded p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">{report.title}</span>
                          <span className={`px-2 py-0.5 text-xs rounded ${
                            report.status === 'PASS' ? 'bg-green-100 text-green-700' :
                            report.status === 'NEED_FIX' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            정렬 {report.alignmentScore} / 논리 {report.logicScore}
                          </span>
                        </div>
                        {report.status === 'PASS' && report.keyPhrases.length > 0 && (
                          <p className="text-xs text-gray-500">
                            핵심 표현: {report.keyPhrases.slice(0, 2).join(', ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-4 bg-gray-50 flex justify-between items-center">
          <p className="text-xs text-gray-500">
            💡 AI 제안은 과거 보고서, 팀 데이터, 프로젝트 정보를 기반으로 생성됩니다.
          </p>
          <button onClick={onClose} className="btn-secondary py-2 px-4">
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}
