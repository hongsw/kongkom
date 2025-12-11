# AI Strategic Keeper (AI 전략 키퍼)

조직의 모든 보고·기획 문서를 **전사 전략 원칙·질문·룰셋에 자동 정렬**시키고, 보고 시점마다 AI가 개입하여 **보완사항·추가 태스크 생성·전사 전략 지표화**를 수행하는 SaaS 플랫폼입니다.

## 주요 기능

### 1. 전사 공통 프롬프트 엔진
- 조직 단위 전략 원칙 정의
- 성공지표 명세 및 리스크 관리
- 금지 패턴 자동 탐지

### 2. 보고 시점 개입 엔진
- Slack, Email, Notion, Jira 연동
- 실시간 전략 정렬 점수 계산
- 자동 보완사항 제안

### 3. 태스크 자동 생성
- 문제점을 작업 단위로 변환
- 외부 도구 연동 (Slack/Jira/Notion)
- 템플릿 기반 태스크 생성

### 4. 전사 지표·대시보드
- 팀별 전략 정렬 점수
- 논리 완성도 및 가설 명시 비율
- 월별 개선 추이 분석

## 기술 스택

- **Frontend**: Next.js 14, React 18, TypeScript, TailwindCSS, Supabase Auth
- **Backend**: FastAPI, Python 3.11, SQLAlchemy, PostgreSQL, Redis
- **AI**: OpenAI GPT-4, Anthropic Claude, LangChain
- **Infrastructure**: Docker, Docker Compose

## 시작하기

### 사전 요구사항

- Docker & Docker Compose
- Node.js 18+
- Python 3.11+
- Git

### 설치 및 실행

1. **저장소 클론**
```bash
git clone <repository-url>
cd kongkom
```

2. **환경 변수 설정**
```bash
# Backend 환경 변수
cp backend/.env.example backend/.env
# .env 파일을 열어 필요한 API 키 설정

# Frontend 환경 변수 (필요한 경우)
cp frontend/.env.example frontend/.env
```

3. **Docker로 실행**
```bash
# 전체 스택 실행
docker-compose up -d

# 로그 확인
docker-compose logs -f

# 중지
docker-compose down
```

4. **개발 모드로 실행 (Docker 없이)**

Backend:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Frontend:
```bash
cd frontend
npm install
npm run dev
```

### 접속 URL

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs
- PostgreSQL: localhost:5432 (user: keeper, password: keeper123, db: ai_keeper)
- Redis: localhost:6379

## 프로젝트 구조

```
kongkom/
├── frontend/               # Next.js 프론트엔드
│   ├── src/
│   │   ├── app/           # App Router pages
│   │   ├── components/    # React 컴포넌트
│   │   ├── contexts/      # React Context
│   │   ├── hooks/         # Custom hooks
│   │   └── lib/           # 유틸리티 및 설정
│   ├── package.json
│   └── Dockerfile
│
├── backend/               # FastAPI 백엔드
│   ├── app/
│   │   ├── api/          # API 엔드포인트
│   │   ├── core/         # 핵심 설정
│   │   ├── models/       # SQLAlchemy 모델
│   │   ├── services/     # 비즈니스 로직
│   │   └── utils/        # 유틸리티
│   ├── requirements.txt
│   ├── main.py
│   └── Dockerfile
│
├── docker-compose.yml     # Docker 오케스트레이션
├── package.json          # 루트 패키지 설정
└── README.md
```

## 주요 API 엔드포인트

### 인증
- `POST /api/v1/auth/register` - 사용자 등록
- `POST /api/v1/auth/token` - 로그인
- `GET /api/v1/auth/me` - 현재 사용자 정보

### 프롬프트 관리
- `POST /api/v1/prompts/org` - 조직 프롬프트 생성
- `PATCH /api/v1/prompts/org/{version_id}` - 프롬프트 업데이트
- `GET /api/v1/prompts/org/latest` - 최신 프롬프트 조회

### 보고서
- `POST /api/v1/reports/submit` - 보고서 제출 및 분석
- `GET /api/v1/reports/{report_id}` - 보고서 조회
- `GET /api/v1/reports/` - 보고서 목록

### 대시보드
- `GET /api/v1/dashboard/overview` - 조직 개요
- `GET /api/v1/dashboard/team/{team_id}` - 팀 대시보드
- `GET /api/v1/dashboard/trends` - 품질 추이

## 데이터베이스 마이그레이션

```bash
# 마이그레이션 생성
cd backend
alembic revision --autogenerate -m "Description"

# 마이그레이션 적용
alembic upgrade head

# 마이그레이션 롤백
alembic downgrade -1
```

## 테스트

```bash
# Backend 테스트
cd backend
pytest

# Frontend 테스트
cd frontend
npm run test
```

## 요금제

| 플랜 | 대상 | 기능 |
|------|------|------|
| **Free** | 개인 | 주 2회 보고 분석, 기본 대시보드 |
| **Team** | 팀 단위 | 무제한 분석, 태스크 자동 생성, 팀 대시보드 |
| **Enterprise** | 전사 | 전사 프롬프트, SSO, SLA, 고급 대시보드 |

## 라이센스

MIT License

## 문의

- Issue Tracker: GitHub Issues
- Email: support@aikeeper.com