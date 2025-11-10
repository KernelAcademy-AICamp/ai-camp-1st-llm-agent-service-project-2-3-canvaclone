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

## 📚 참고 문서

- **프로젝트 가이드**: `CLAUDE.md` (Claude Code 전용)
- **Univer 공식 문서**: [docs.univer.ai](https://docs.univer.ai)
- **Remotion 문서**: [remotion.dev](https://remotion.dev)
- **Next.js 문서**: [nextjs.org/docs](https://nextjs.org/docs)

## 🤝 기여하기

1. 이슈 생성 또는 기존 이슈 확인
2. Feature 브랜치 생성: `git checkout -b feature/amazing-feature`
3. 변경사항 커밋: `git commit -m 'feat: Add amazing feature'`
4. 브랜치 푸시: `git push origin feature/amazing-feature`
5. Pull Request 생성

## 📄 라이센스

이 프로젝트는 MIT 라이센스 하에 배포됩니다.

## 🙏 감사의 말

- [Canva](https://canva.com) - 디자인 영감
- [Univer](https://univer.ai) - Office 에디터 프레임워크
- [Remotion](https://remotion.dev) - 비디오 에디터 프레임워크
- [Fabric.js](http://fabricjs.com) - 캔버스 라이브러리
