아래는 위 내용을 **그대로 제품화 가능한 수준의 Spec-Driven 문서**로 정리한 것이다.
바로 개발 티켓으로 쪼갤 수 있도록 **기능 명세·요구사항·흐름·데이터 구조·지표·권한 모델**까지 포함했다.

---

# 🔥 AI 전략 키퍼(Strategic Keeper) — Spec Driven Document (v0.9)

## 0. 목적(Purpose)

조직의 모든 보고·기획 문서를 **전사 전략 원칙·질문·룰셋에 자동 정렬**시키고, 보고 시점마다 AI가 개입하여 **보완사항·추가 태스크 생성·전사 전략 지표화**를 수행하는 SaaS.

---

# 1. Core Modules

## 1.1 전사 공통 프롬프트 엔진 (Org Prompt Engine)

### 기능

* 조직 단위로 “전사 공통 프롬프트 세트” 정의
* 항목 예시

  * 전략 가설 정의
  * 성공지표 명세
  * 리스크 3종 + 대응책
  * 대안 시나리오
  * 금지 패턴(모호한 표현·지표 없음·1개 가설만 작성 등)

### 요구사항

* 조직 관리자(Role: Org Admin)는 프롬프트 세트를 생성/편집 가능
* 팀 관리자는 팀 단위 오버라이드(10~20% 범위) 가능
* 버전 관리 필요: (version_id, created_at, created_by)

### API Spec (간단)

```
POST /prompts/org
PATCH /prompts/org/{version_id}
GET /prompts/org/latest
```

---

## 1.2 보고 시점 개입 엔진 (Report Intervention Runner)

### 트리거

* Slack: /keeper submit
* Email: "제출" 라벨 태깅
* Notion/Jira: 특정 상태 전환 (Submitted, Review Requested)

### 처리 단계

1. **입력 텍스트 분석**
2. **전사 프롬프트 기반 전략 정렬 점수 계산**
3. **누락된 항목 자동 탐지**
4. **보완/재설정 메시지 생성**
5. **태스크 자동 생성(옵션)**

### 출력 분류

* PASS: 상신 가능
* NEED_FIX: 보완 필요 + 체크리스트
* RESET: 방향 재설정 필요 + 핵심 지적 + 추천 방향

### 예시 출력 구조(JSON)

```json
{
  "status": "NEED_FIX",
  "scores": {
    "alignment": 62,
    "logic": 58,
    "hypothesis_explicitness": false
  },
  "missing_items": ["시장 데이터", "리스크 대응안"],
  "tasks": [
    {"title": "경쟁사 3개 가격 조사", "assignee": "auto", "priority": "M"},
    {"title": "리스크 가설 3개 정의", "priority": "H"}
  ]
}
```

---

## 1.3 태스크 자동 생성 모듈 (Auto Task Generator)

### 동작 원칙

* 문제점을 “작업 단위(Task)”로 변환
* 작업을 Slack/Jira/Notion으로 즉시 생성
* 템플릿 매핑 필요:

  * “시장 데이터 부족” → “시장조사 태스크 템플릿”
  * “리스크 없음” → “리스크 3종 정의 템플릿”

### 기능 요구사항

* 외부 연동 OAuth
* Retry Queue
* Task 템플릿 라이브러리

---

## 1.4 전사 지표·대시보드 (Insight Dashboard)

### KPI 정의

**팀 단위**

* 평균 전략 정렬 점수
* 평균 논리 완성도
* 가설 명시 비율
* 1차 제출 통과율
* 재작업 평균 태스크 수
* 리드타임 변화

**전사 단위**

* Keeper 사용 vs 미사용 팀 리드타임 비교
* 전략 위반 TOP 5 패턴
* 월별 프롬프트 개선 포인트

### 필수 View

* Org Overview
* Team Scoreboard
* Report Quality Trend
* Prompt Evolution Log

---

## 1.5 무료/프리 티어 관리 (Free Tier Engine)

### 정책

* **개인 사용자:** 주 2회 보고 무료 분석
* **팀 PoC:** 1~2개 팀 30일 무료 → Before/After 리포트 자동 생성
* 초과 시 업셀링 메시지 자동 노출

### 제한 처리 로직

```
if user.weekly_submission > free_limit:
    return "LIMIT_EXCEEDED"
```

---

# 2. 사용자 플로우 (User Flow)

## 2.1 보고자(Reporter)

1. Slack/Notion에서 문서 제출
2. Keeper가 자동 분석
3. PASS/NEED_FIX/RESET결과 반환
4. 필요 시 태스크 자동 생성
5. 보고자는 태스크 해결 → 재제출

## 2.2 관리자(Admin)

1. 전사 프롬프트 업데이트
2. 팀별 분석 점수 확인
3. 반복 패턴 분석
4. 교육/코칭 대상 파악
5. 전사 개선 사이클 실행

---

# 3. 데이터 모델 (필수 핵심)

### Report

| 필드              | 설명                  |
| --------------- | ------------------- |
| report_id       | UUID                |
| user_id         | 작성자                 |
| team_id         | 소속 팀                |
| content         | 제출된 보고 텍스트          |
| prompt_version  | 평가 시 사용된 프롬프트 버전    |
| score_alignment | 전략 정렬 점수            |
| score_logic     | 논리 점수               |
| status          | PASS/NEED_FIX/RESET |

### Prompt

| 필드         | 설명       |
| ---------- | -------- |
| version_id | 버전       |
| org_id     | 조직       |
| content    | JSON 스키마 |
| created_at | 생성일      |

---

# 4. 운영 규칙 및 권한 모델

### Role: Reporter

* 보고 제출
* 피드백 수신
* 태스크 확인

### Role: Team Admin

* 팀 프롬프트 오버라이드
* 팀 대시보드 조회

### Role: Org Admin

* 전사 프롬프트 작성/수정
* 전사 지표 확인
* 요금제 관리

---

# 5. 기술 스택 제안

### Backend

* Python FastAPI 또는 Node.js (LangGraph/LCEL 가능)
* Redis + RQ (비동기 평가 큐)
* PostgreSQL (조직/보고/프롬프트 버전 관리)

### LLM Layer

* GPT-4.1 / o1 / Claude-3.7 Sonnet 기반 평가 체인
* 평가 스키마 기반 정량화 Prompt Template Engine

### Integrations

* Slack App
* Notion + Jira API
* Google Workspace (메일 라벨링)

### Dashboard

* Next.js + Supabase Auth
* Metabase/Redash 연결 가능

---

# 6. 요금제 패키지 (초안)

| 플랜             | 대상   | 기능                                            |
| -------------- | ---- | --------------------------------------------- |
| **Free**       | 개인   | 주 2회 보고 분석 / PDF 출력 없음 / 대시보드 없음              |
| **Team**       | 팀 단위 | 무제한 보고 분석 / 태스크 자동 생성 / 팀 대시보드 / 팀 프롬프트       |
| **Enterprise** | 전사   | 전사 프롬프트 / LDAP·SSO / SLA / 고급 대시보드 / 데이터 거버넌스 |

---

# 7. 제품 스토리 (내부·투자 설명용)

> **AI 전략 키퍼는 보고의 “품질 문제”를 해결하는 도구가 아니라
> 조직이 전략적 사고를 학습하도록 강제하는 인프라다.
> 보고 시점마다 개입하고, 부족한 부분을 태스크로 분할하며,
> 그 모든 결과를 대시보드로 전사에 보여준다.
> 개인은 무료로 쓰고, 팀과 조직이 성장할수록 자연스럽게 유료 확산된다.**

---

필요하면 다음을 만들어주겠다:

* **와이어프레임 / 플로우차트(FigJam 스타일)**
* **요구사항을 JIRA 티켓 형태로 분해한 버전**
* **DB 스키마 DDL**
* **프롬프트 평가 스키마 템플릿 (AI가 점수 매기는 JSON 스키마)**

어떤 버전부터 만들까?
