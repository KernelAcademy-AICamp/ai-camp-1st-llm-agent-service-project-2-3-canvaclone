# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Canva clone built with Next.js 14, featuring a Fabric.js-based canvas editor with AI image generation, background removal, and template management. The project uses a feature-based architecture with Hono for API routing.

## Development Commands

```bash
# Development
npm run dev                # Start dev server at http://localhost:3000

# Build & Production
npm run build             # Build for production
npm run start             # Start production server

# Linting
npm run lint              # Run ESLint

# Database (Drizzle ORM)
npm run db:generate       # Generate migrations from schema changes
npm run db:migrate        # Run pending migrations
npm run db:studio         # Open Drizzle Studio (database GUI)
```

## Environment Setup

Copy `.env.example` to `.env.local` and configure:
- **Database**: `DATABASE_URL` (PostgreSQL via Neon)
- **Authentication**: NextAuth.js with GitHub/Google OAuth + credentials
- **External Services**:
  - Unsplash (image search)
  - UploadThing (file uploads)
  - Replicate (AI image generation & background removal)
  - Stripe (subscription payments)

## Architecture

### Feature-Based Structure

The codebase uses feature modules in `src/features/`:
- **`editor/`**: Fabric.js canvas editor with complex hook composition
- **`projects/`**: Project CRUD operations
- **`auth/`**: Authentication UI and utilities
- **`subscriptions/`**: Stripe integration and paywall logic
- **`ai/`**: Replicate API integration (image generation, bg removal)
- **`images/`**: Unsplash image search

Each feature typically contains:
- `components/`: React components
- `hooks/`: React hooks
- `api/`: React Query hooks (client-side API calls)
- `store/`: Zustand stores

### API Routing with Hono

API routes use Hono framework via Next.js catch-all route:
- **Location**: `src/app/api/[[...route]]/route.ts`
- **Pattern**: Hono app with modular route handlers (ai.ts, projects.ts, users.ts, etc.)
- **Auth**: Uses `@hono/auth-js` middleware with NextAuth.js config
- **Type Safety**: `AppType` export enables end-to-end type safety with React Query

### Canvas Editor Architecture

The editor (`src/features/editor/`) is built around `use-editor.ts` hook which composes multiple specialized hooks:
- **`use-history`**: Undo/redo functionality
- **`use-hotkeys`**: Keyboard shortcuts
- **`use-clipboard`**: Copy/paste operations
- **`use-auto-resize`**: Canvas container responsiveness
- **`use-canvas-events`**: Fabric.js event handlers
- **`use-load-state`**: Load saved project JSON
- **`use-window-events`**: Browser-level event handlers

The `buildEditor()` function creates an `Editor` object with methods for all canvas operations (add shapes, text, images, filters, etc.).

### Authentication Flow

- **Provider**: NextAuth.js v5 (beta)
- **Adapters**: Drizzle adapter for PostgreSQL
- **Strategies**: OAuth (GitHub, Google) + credentials (bcrypt hashed passwords)
- **Config**: `src/auth.config.ts` + `src/auth.ts`
- **Middleware**: `src/middleware.ts` protects routes

### Database Schema

Drizzle ORM schema in `src/db/schema.ts`:
- **users**: User accounts (email/password or OAuth)
- **accounts**: OAuth provider accounts (NextAuth adapter)
- **sessions**: (NextAuth adapter)
- **projects**: User-created designs with JSON state
- **subscriptions**: Stripe subscription records

## Key Technical Patterns

### Fabric.js Canvas State Management

Projects are saved as JSON containing:
- Canvas dimensions and background
- All objects (shapes, text, images) with properties
- Custom properties via `JSON_KEYS` constant (see `types.ts`)

When loading: `canvas.loadFromJSON()` reconstructs the entire canvas state.

### Type Safety Across Stack

React Query + Hono RPC pattern provides type-safe client-server communication:
```typescript
// Server defines routes with Hono + Zod validation
app.get("/projects", ...)

// Client imports AppType for autocomplete
const { data } = useQuery({
  queryFn: async () => {
    const response = await client.api.projects.$get();
    return response.json();
  }
});
```

### Subscription/Paywall System

- `use-paywall.ts` hook checks subscription status
- Triggers `subscription-modal` when hitting limits
- Stripe integration in `src/app/api/[[...route]]/subscriptions.ts`
- Webhook handling for subscription events

---

## Current Implementation Status

### Excel Editor (Univer.js)

**Location**: `/editor/excel/[projectId]`

**Status**: ✅ **Fully Working**
- Cell editing with `UniverSheetsZenEditorPlugin`
- Image insertion using `IDrawingManagerService.getBatchAddOp()`
- Proper plugin registration with `registerPlugins()` array method
- All official Univer v0.10.14 patterns followed

**Key Components**:
- `src/app/editor/excel/[projectId]/page.tsx` - Main Excel editor page
- Uses official Univer initialization pattern from `univer-원본/examples/src/sheets/main.ts`
- Includes Worker support for formula calculations

**Image Insertion Implementation**:
```typescript
const handleAddImage = async () => {
  // 1. Fetch image and convert to base64
  const response = await fetch('/coming_soon.png');
  const blob = await response.blob();
  const base64 = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });

  // 2. Get Univer services
  const injector = univer.__getInjector();
  const commandService = injector.get(ICommandService);
  const drawingManagerService = injector.get(IDrawingManagerService);

  // 3. Create drawing parameters
  const drawingParam = {
    unitId: workbookId,
    subUnitId: sheetId,
    drawingId: `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    drawingType: 0, // DrawingTypeEnum.DRAWING_IMAGE
    imageSourceType: 'BASE64',
    source: base64,
    transform: { left, top, width, height },
    docTransform: { ... },
  };

  // 4. Generate proper operation using service
  const { undo, redo, objects } = drawingManagerService.getBatchAddOp([drawingParam]);

  // 5. Execute command with generated op
  await commandService.executeCommand("sheet.mutation.set-drawing-apply", {
    op: redo,
    unitId: workbookId,
    subUnitId: sheetId,
    objects: objects,
    type: 0, // DrawingApplyType.INSERT
  });
};
```

**Critical Pattern**:
- ✅ Always use `getBatchAddOp()` to generate `op` - never pass `null`
- ✅ Use `registerPlugins([...])` array method, not individual `registerPlugin()` calls
- ✅ Include all facade imports (`@univerjs/*/facade`)
- ✅ Silent fail on errors (no console logs or alerts in production)

### Video Editor (Remotion)

**Location**: `/editor/video/[projectId]`

**Status**: ✅ **Fully Migrated**
- Complete Remotion-based video editing system (300+ files)
- Timeline, scene, player, control items, menu items
- Animated text presets (20+ animation types)
- Audio visualizations (wave, radial, lineal, hill bars)
- API routes for Pexels, transcription, rendering, AI voice

**Key Features**:
- Drag-and-drop timeline editing
- Media uploads with S3 presigned URLs
- Video/audio/image/text layers
- Transitions and effects
- Download progress tracking

### Image Editor

**Status**: ⏳ **Pending Implementation**
- Planned: tui-image-editor integration
- Fabric.js preview layer pattern

### Word Editor (Univer Docs)

**Location**: `/editor/word/[projectId]`

**Status**: ✅ **Fully Working**
- A4 document layout with proper margins
- Image insertion via HTML Preview system
- Draggable/movable images with rotation support
- Proper plugin registration following official pattern

**Key Components**:
- `src/app/editor/word/[projectId]/page.tsx` - Main Word editor page
- Uses official Univer Docs initialization pattern from `univer-원본/examples/src/docs/main.ts`
- Includes Drawing plugins for image support

**Image Insertion Implementation**:
```typescript
const handlePreviewComplete = async (position, config, isInUniverArea) => {
  // 1. Convert screen coordinates to Univer document coordinates
  const univerContainer = document.getElementById('univer-docs-container');
  const containerRect = univerContainer.getBoundingClientRect();
  const scrollLeft = scrollContainer?.scrollLeft || 0;
  const scrollTop = scrollContainer?.scrollTop || 0;

  // Calculate document-relative position (accounting for offset, scroll, zoom)
  const docX = (position.x - containerRect.left + scrollLeft) / documentZoom;
  const docY = (position.y - containerRect.top + scrollTop) / documentZoom;

  // 2. Create docTransform with calculated position
  const docTransform = {
    size: { width: imageWidth, height: imageHeight },
    positionH: {
      relativeFrom: ObjectRelativeFromH.PAGE,
      posOffset: docX,
    },
    positionV: {
      relativeFrom: ObjectRelativeFromV.PAGE,
      posOffset: docY,
    },
    angle: 0,
  };

  // 3. Convert to transform and create drawing object
  const transform = docDrawingPositionToTransform(docTransform);
  const docDrawing = {
    unitId: docId,
    subUnitId: docId,
    drawingId: `image-${Date.now()}-${Math.random()}`,
    drawingType: DrawingTypeEnum.DRAWING_IMAGE,
    imageSourceType: 'BASE64',
    source: base64,
    transform: transform,
    docTransform: docTransform,
    layoutType: PositionedObjectLayoutType.WRAP_SQUARE, // Makes image draggable!
    wrapText: WrapTextType.BOTH_SIDES,
    // ... other properties
  };

  // 4. Execute command with correct ID
  await commandService.executeCommand('doc.command.insert-doc-image', {
    unitId: docId,
    drawings: [docDrawing],
  });
};
```

**Critical Patterns**:
- ✅ Use `'doc.command.insert-doc-image'` command (NOT `doc.mutation.set-drawing-apply`)
- ✅ Use `PositionedObjectLayoutType.WRAP_SQUARE` for draggable images (NOT INLINE)
- ✅ Use `docDrawingPositionToTransform()` utility to convert position
- ✅ Calculate mouse position with container offset + scroll + zoom
- ✅ Import: `DrawingTypeEnum`, `ObjectRelativeFromH/V`, `PositionedObjectLayoutType`, `WrapTextType`
- ✅ Import: `docDrawingPositionToTransform` from `@univerjs/docs-ui`
- ✅ Two separate containers: `UniverUIPlugin` uses 'univer-docs-container', `UniverDocsUIPlugin` uses 'univerdoc'

### PPT Editor

**Status**: ⏳ **Pending Implementation**
- Planned: Univer Slides
- HTML Preview system already integrated
- Similar patterns to Excel/Word editors

---

## Multi-Editor Architecture

The application supports multiple independent editor types with unified Fabric.js preview pattern:

### Editor Types

```
/editor/excel/[projectId]   - ✅ HTML Preview + Univer Sheets (Excel)
/editor/word/[projectId]    - ✅ HTML Preview + Univer Docs (Word)
/editor/ppt/[projectId]     - ⏳ HTML Preview + Univer Slides (PPT)
/editor/image/[projectId]   - ⏳ HTML Preview + tui-image-editor
/editor/video/[projectId]   - ✅ HTML Preview + Remotion
```

### Fabric Preview Pattern (Universal)

**Core Concept**: Fabric.js serves as temporary preview layer for all editors:

1. **Click**: User selects tool from left menu
2. **Mouse Down**: Create semi-transparent Fabric preview object
3. **Drag**: Preview follows mouse cursor (position update, fixed size)
4. **Mouse Up**: Delete Fabric preview → Create real object in target editor

**Example Flow**:
```
Image Tool Selected
  ↓
User clicks canvas
  ↓
Fabric: Semi-transparent image appears (opacity: 0.5)
  ↓
User drags → Image follows cursor
  ↓
Mouse up at position (x, y)
  ↓
Fabric: Delete preview
  ↓
Target Editor: Create actual object at (x, y)
  - Office Mode → univerWorkbook.addImage(x, y)
  - Image Mode → tuiImageEditor.addImageObject(x, y)
  - Video Mode → remotionEditor.addLayer(x, y)
```

### Layout Structure

```
┌────────────┬─────────────────────────┬────────────┐
│  Left Menu │   Center Editor         │ Right Panel│
│            │   (Always Visible)      │            │
│  [Tools]   │                         │ [Props]    │
│  [Tools]   │   Fabric Preview Layer  │ [Settings] │
│  [Tools]   │   (Active During Drag)  │            │
└────────────┴─────────────────────────┴────────────┘
```

- **Left Menu**: Editor-specific tools
- **Center**: Target editor (Univer/tui/Remotion)
- **Right Panel**: Properties and settings
- **Fabric Layer**: Preview overlay only

---

## Resolved Issues (For Reference)

### 1. Excel Cell Input Not Working (RESOLVED - 2025-11-08)

**Root Cause**: Incorrect plugin registration pattern

**Solution**: Changed from individual `registerPlugin()` calls to `registerPlugins([...])` array method with proper order

**Key Learning**: Always follow official library patterns exactly

### 2. Image Insertion Not Visible (RESOLVED - 2025-11-09)

**Root Cause**: Passing `op: null` to command instead of generating proper operation

**Solution**: Use `IDrawingManagerService.getBatchAddOp()` to generate proper `{ undo, redo, objects }`

**Key Pattern**:
```typescript
const { undo, redo, objects } = drawingManagerService.getBatchAddOp([drawingParam]);
await commandService.executeCommand("sheet.mutation.set-drawing-apply", {
  op: redo,  // ✅ Use generated op
  unitId, subUnitId, objects,
  type: 0,
});
```

### 3. Zen Editor Scroll Issue (ABANDONED)

**Problem**: Cell input box follows scroll

**Attempted Fixes**:
- CSS `position: fixed` - didn't work
- Auto-close on scroll with `CancelZenEditCommand` - didn't work

**Decision**: Keep original behavior (same as Univer official example)

---

## Dashboard Routing

**Entry Point**: `src/app/(dashboard)/banner.tsx`

**Routes**:
- "Start creating" button → `/editor/excel/new`
- Future: Separate buttons for Excel/Word/PPT

```typescript
const onClick = () => {
  setIsLoading(true);
  router.push("/editor/excel/new");
};
```

---

## Git Workflow

- Direct commits to `main` branch (no feature branches)
- Commit after each completed task
- Korean commit messages (user preference: "커밋 메시지는 항상 한글로")
- Auto-push without approval
- **Test BEFORE committing** (user emphasis: "이해력 떨어지는 클로드야 이래서 테스트 끝나면 commit 하라니까")

**Commit Pattern**:
```bash
# Test first
npm run dev
# Verify functionality
# Then commit
git add -A && git commit -m "한글 커밋 메시지" && git push
```

---

## Additional Pages (Non-Editor)

1. **AI Generation Page** (`/create`) - URL clone implementation
2. **Lounge Page** (`/lounge`) - URL clone implementation
3. **Subscription Page** (`/subscription`) - URL clone implementation
4. **Links Page** (`/links`) - URL clone implementation
5. **Auth Pages** (`/auth/*`) - PRD-based standard implementation
6. **Admin Pages** (`/admin/*`) - PRD-based standard implementation

**URL Clone Method**:
- Receive: URL + annotated screenshot (arrows + feature notes)
- Priority: 100% design accuracy first
- Implementation: Follow screenshot annotations for functionality

---

## Dependencies

### Univer.js (v0.10.14)

**Core Plugins**:
```json
{
  "@univerjs/core": "^0.10.14",
  "@univerjs/design": "^0.10.14",
  "@univerjs/docs": "^0.10.14",
  "@univerjs/docs-ui": "^0.10.14",
  "@univerjs/engine-formula": "^0.10.14",
  "@univerjs/engine-render": "^0.10.14",
  "@univerjs/sheets": "^0.10.14",
  "@univerjs/sheets-formula": "^0.10.14",
  "@univerjs/sheets-ui": "^0.10.14",
  "@univerjs/sheets-zen-editor": "^0.10.14",
  "@univerjs/ui": "^0.10.14"
}
```

**Drawing Plugins** (for images):
```json
{
  "@univerjs/drawing": "^0.10.14",
  "@univerjs/drawing-ui": "^0.10.14",
  "@univerjs/docs-drawing-ui": "^0.10.14",
  "@univerjs/sheets-drawing": "^0.10.14",
  "@univerjs/sheets-drawing-ui": "^0.10.14"
}
```

### Video Editor (Remotion)

```json
{
  "vaul": "^latest",
  "@tanstack/react-query": "^latest",
  "react-markdown": "^latest",
  "remark-gfm": "^latest",
  "shiki": "3.14.0",
  "@designcombo/types": "^latest",
  "@designcombo/state": "^latest",
  "@designcombo/events": "^latest"
}
```

---

## Testing & Development Notes

- No test suite currently exists
- Use `npm run db:studio` to inspect database during development
- Editor changes require understanding Fabric.js API and custom hook interactions
- API route changes: modify files in `src/app/api/[[...route]]/`, types auto-update for clients
- Always test in browser before committing
- Check browser console (F12) for errors during testing

---

## Recent Commits

**2025-11-09**: "이미지 삽입 성공"
- Removed all debug logs and alert messages
- Silent fail on errors
- Clean image insertion using `getBatchAddOp()`

**2025-11-08**: Excel cell input bug resolved
- Fixed plugin registration pattern
- Changed to official Univer initialization

**2025-11-07**: Dashboard routing updated
- "Start creating" → `/editor/excel/new`

**2025-11-06**: Shape creation API integrated
- Univer command system implementation
- Drawing plugins registered

**2025-11-05**: Video editor migrated
- Complete Remotion-based system (300+ files)
- Canvas layer click-through fix applied
