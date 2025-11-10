# ai-camp-1st-llm-agent-service-project-2-3팀 
🤖 LLM Agent 기반 CanvaClone 서비스 개발

## 1. 👥 팀원 및 역할

| 이름 | GitHub |
| :--- |  :--- |
| [김언석] |  [rhgiddp] |

---

## 2. 🎯 프로젝트 개요

# Canva Clone - 다중 에디터 플랫폼

Next.js 14 기반의 올인원 크리에이티브 에디터 플랫폼입니다. Canva의 핵심 기능을 구현하고, 다양한 전문 에디터(Excel, Word, PPT, Image, Video)를 하나의 플랫폼에 통합했습니다.

## ✨ 주요 기능

### 🎨 캔버스 에디터 (Fabric.js)
- 드래그 앤 드롭 디자인 시스템
- 레이어 관리 및 그룹화
- 텍스트, 도형, 이미지 편집
- AI 이미지 생성 및 배경 제거
- 템플릿 라이브러리

### 📊 엑셀 에디터 (Univer.js)
- 셀 편집 및 수식 계산 (Zen Editor)
- 이미지 삽입 및 드로잉 기능
- Excel 파일 임포트/익스포트 (.xlsx)
- 컬럼 너비, 행 높이 보존

### 📄 워드 에디터 (Univer Docs)
- A4 문서 레이아웃
- 이미지 삽입 및 드래그 이동
- 리치 텍스트 편집
- HTML 프리뷰 시스템

### 🎬 비디오 에디터 (Remotion)
- 타임라인 기반 편집
- 씬 및 레이어 관리
- 애니메이션 텍스트 프리셋 (20+ 종류)
- 오디오 시각화 (파형, 방사형, 막대 등)
- Pexels 미디어 통합
- 음성 합성 (AI Voice)

### 🖼️ 이미지 에디터 (Planned)
- tui-image-editor 통합 예정
- Fabric.js 프리뷰 레이어

### 📽️ PPT 에디터 (Planned)
- Univer Slides 통합 예정

## 🛠️ 기술 스택

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Canvas**: Fabric.js
- **Office Suite**: Univer.js v0.10.14 (Sheets, Docs, Slides)
- **Video**: Remotion, @designcombo packages
- **State**: Zustand
- **API**: React Query + Hono RPC

### Backend
- **API Framework**: Hono.js
- **Database**: PostgreSQL (Neon) + Drizzle ORM
- **Auth**: NextAuth.js v5 (GitHub, Google, Credentials)
- **File Upload**: UploadThing
- **Payments**: Stripe

### AI Services
- **Image Generation**: Replicate API
- **Background Removal**: Replicate API
- **Image Search**: Unsplash API

## 📁 프로젝트 구조

```
src/
├── app/
│   ├── (dashboard)/          # 대시보드 페이지
│   ├── editor/
│   │   ├── excel/[projectId] # Univer Sheets 에디터
│   │   ├── word/[projectId]  # Univer Docs 에디터
│   │   ├── video/[projectId] # Remotion 비디오 에디터
│   │   ├── image/[projectId] # 이미지 에디터 (예정)
│   │   └── ppt/[projectId]   # PPT 에디터 (예정)
│   └── api/[[...route]]/     # Hono API 라우트
├── features/
│   ├── editor/               # 공통 에디터 컴포넌트
│   ├── video-editor-remotion/# Remotion 비디오 에디터
│   ├── projects/             # 프로젝트 CRUD
│   ├── auth/                 # 인증 UI
│   ├── subscriptions/        # Stripe 구독
│   └── ai/                   # AI 통합
└── db/
    └── schema.ts             # Drizzle 데이터베이스 스키마
```

## 🚀 시작하기

### 1. 환경 변수 설정

`.env.example`을 `.env.local`로 복사하고 설정:

```bash
# Database
DATABASE_URL=postgresql://...

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-here

# OAuth Providers
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# AI Services
REPLICATE_API_TOKEN=
UNSPLASH_ACCESS_KEY=

# File Upload
UPLOADTHING_SECRET=
UPLOADTHING_APP_ID=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 데이터베이스 마이그레이션

```bash
npm run db:generate  # 마이그레이션 생성
npm run db:migrate   # 마이그레이션 실행
npm run db:studio    # Drizzle Studio 실행 (GUI)
```

### 4. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 접속

## 📝 개발 명령어

```bash
# 개발
npm run dev              # 개발 서버 시작 (localhost:3000)

# 빌드
npm run build            # 프로덕션 빌드
npm run start            # 프로덕션 서버 시작

# 코드 품질
npm run lint             # ESLint 실행

# 데이터베이스
npm run db:generate      # 스키마 변경 → 마이그레이션 생성
npm run db:migrate       # 마이그레이션 실행
npm run db:studio        # Drizzle Studio (GUI)
```

## 🎯 에디터별 특징

### Excel 에디터
- **경로**: `/editor/excel/new` 또는 `/editor/excel/[projectId]`
- **기능**:
  - Zen Editor로 셀 편집
  - 수식 계산 (Worker 기반)
  - 이미지 삽입 (Drawing Service)
  - Excel 익스포트 (타입/포맷/수식 보존)
- **플러그인**: UniverSheetsZenEditorPlugin, UniverSheetsDrawingPlugin

### Word 에디터
- **경로**: `/editor/word/[projectId]`
- **기능**:
  - A4 문서 레이아웃 (여백 포함)
  - 이미지 드래그 이동 (WRAP_SQUARE 레이아웃)
  - HTML 프리뷰 시스템
- **플러그인**: UniverDocsPlugin, UniverDocsDrawingUIPlugin

### Video 에디터
- **경로**: `/editor/video/[projectId]`
- **기능**:
  - 타임라인 편집 (300+ 파일)
  - 애니메이션 텍스트 (20+ 프리셋)
  - 오디오 비주얼라이제이션
  - S3 프리사인 URL 업로드
- **라이브러리**: Remotion, @designcombo packages

## 🔄 최근 업데이트

### 2025-11-10
- ✅ **Excel 익스포트 개선**
  - 셀 타입 보존 (숫자, 문자열, 불린)
  - 수식 및 리치 텍스트 처리
  - 컬럼 너비, 행 높이 적용
  - 빈 행/열 자동 제거

### 2025-11-08
- ✅ **Excel 에디터 버그 수정**
  - Zen Editor 입력 문제 해결
  - 이미지 삽입 구현 (getBatchAddOp 사용)
  - 플러그인 등록 패턴 수정

### 2025-11-06
- ✅ **비디오 에디터 마이그레이션**
  - 원본 소스(300+ 파일) 완전 통합
  - Framer Motion 타입 에러 수정

## 🏗️ 아키텍처 패턴

### HTML 프리뷰 시스템 (Universal)
모든 에디터에서 Fabric.js를 임시 프리뷰 레이어로 사용:

1. **클릭**: 도구 선택 (이미지, 도형 등)
2. **마우스 다운**: 반투명 Fabric 프리뷰 생성
3. **드래그**: 프리뷰가 커서를 따라 이동
4. **마우스 업**: Fabric 삭제 → 타겟 에디터에 실제 객체 생성

### Feature-Based 구조
각 기능은 독립된 모듈로 구성:
- `components/`: React 컴포넌트
- `hooks/`: React hooks
- `api/`: React Query hooks
- `store/`: Zustand stores

### Type-Safe API
Hono RPC 패턴으로 클라이언트-서버 타입 안전성 보장:

```typescript
// Server (Hono)
app.get("/projects", ...)

// Client (React Query)
const { data } = useQuery({
  queryFn: async () => {
    const response = await client.api.projects.$get();
    return response.json(); // 타입 자동 추론
  }
});
```

## 5. 🌳 레포지토리 구조

```
/ 
├── backend/        # API 서버 (FastAPI/Django 소스코드)
├── frontend/       # 웹 UI (Streamlit/React 소스코드)
├── core/           # RAG 파이프라인, 임베딩 등 핵심 AI 로직
├── scripts/        # 배치 스크립트, 데이터 수집/전처리 유틸리티
├── notebooks/      # 데이터 탐색, 모델 테스트용 Jupyter Notebook
├── data/           # (Git-ignored) 원본/전처리 데이터
├── docs/           # 아키텍처, ERD, WBS 등 문서 산출물
│
├── .env.example    # 환경 변수 템플릿
├── requirements.txt# Python 의존성
└── README.md       # 프로젝트 소개 문서
```

---

## 6. 룰 & 가이드라인 (Rules & Guidelines)

### 6.1. 핵심 수행 규칙
1.  **매일 오전 10시 KST** : 팀 스크럼 진행 (어제 한 일, 오늘 할 일, 장애물 공유)
2.  **문서화**: 아키텍처, ERD 등 주요 산출물은 **[Notion 링크]`** 에 문서화하고 팀원과 공유합니다.
3.  **환경 통일**: Python 및 주요 라이브러리 버전을 통일하여 개발 환경 차이로 인한 문제를 방지합니다. (`requirements.txt` 준수)
4.  **보안**: API Key, DB 접속 정보 등 민감 정보는 `.env` 파일을 사용하며, 절대로 Git에 커밋하지 않습니다. (`.gitignore` 확인)

### 6.2. Git 브랜치 전략
본 프로젝트는 **Git Flow**를 기반으로 한 브랜치 전략을 따릅니다.

-   **`master`**: 최종 릴리즈(배포) 브랜치. (7주차 발표회)
-   **`develop`**: 개발의 중심이 되는 브랜치.
-   **`feature/[기능명]`**: 신규 기능 개발 브랜치. (예: `feature/pdf-processing`)
    -   개발 완료 후 `develop` 브랜치로 Pull Request(PR)
-   **`hotfix/[버그명]`**: `master` 브랜치의 긴급 버그 수정.


```
[개발 플로우]

feature 브랜치 생성 (git checkout -b feature/my-feature develop)

기능 개발 및 커밋

develop 브랜치로 PR 요청 (코드 리뷰 진행)

develop 브랜치에 Merge
```

---

## 7. 🗓️ 프로젝트 로드맵 (7-Week Plan)

| 주차 | 핵심 목표 | 주요 산출물 |
| :--- | :--- | :--- |
| **1주차** | **기획 및 아키텍처 설계** | 시스템 아키텍처, ERD, WBS |
| **2주차** | **데이터 수집 및 전처리** | 데이터 수집/전처리/배치 모듈 코드 |
| **3주차** | **임베딩 및 벡터 DB 구축** | 임베딩 추출/DB 저장 모듈 코드 |
| **4주차** | **핵심 로직 구현 (RAG/Agent)** | RAG 응답 기능 소스코드 |
| **5주차** | **애플리케이션 기능 개발** | 유사도 검색, 비교, 추천 기능 코드 |
| **6주차** | **UI/UX 구현 및 고도화** | 트렌드 분석/웹 UI 소스코드 |
| **7주차** | **최적화, 테스트 및 배포** | **동작하는 웹 서비스 (최종 산출물)** |

---

## 8. 📄 산출물 링크 (Documentation)

> 팀의 Notion, Fimga 등 관련 링크를 업데이트하세요.

-   **[➡️ 서비스 기획서 및 요구사항 명세서]([링크])`**
-   **[➡️ 시스템 아키텍처 다이어그램]([링크])`**
-   **[➡️ 데이터베이스 ERD]([링크])`**
-   **[➡️ 팀 WBS / Scrum 보드]([링크])`**

---

## 9. 🏁 최종 결과물 (Final Deliverables)

1.  **웹 UI 기반 서비스**: `[최종 배포된 서비스 URL]`
2.  **데이터 처리 모듈**: 데이터 수집, 전처리, 배치 프로세싱 모듈 소스코드
3.  **임베딩 및 DB 모듈**: 임베딩 추출 및 Vector DB 저장 모듈 소스코드
4.  **핵심 기능 모듈**: RAG 응답, 유사 논문 추천, 비교, 트렌드 분석 모듈 코드
5.  **최종 발표 자료 및 데모 영상**



