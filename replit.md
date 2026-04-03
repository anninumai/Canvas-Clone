# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Whiteboard App (artifacts/whiteboard)

Frontend-only whiteboard app (Miro/FigJam inspired) built with React + Vite. All state persists via localStorage (`whiteboard-state` key).

### Element Types
- **Sticky notes** — colored sticky notes with editable text
- **Text** — free text labels
- **Shapes** — rectangle, ellipse, diamond, line
- **Images** — inserted via toolbar, drag & drop, or clipboard paste; supports captions (double-click to add)
- **Frames** — container boxes with editable titles; elements placed inside become children and move with the frame

### Key Architecture
- `types.ts` — `BoardElement` union type (`StickyElement | ShapeElement | TextElement | ImageElement | FrameElement`); `BaseElement` has optional `parentId` for frame containment
- `use-board.ts` — state management hook with undo/redo history (50 steps), localStorage persistence, layer ordering
- `canvas.tsx` — handles pointer events, drag/move/resize, parent-child frame relationships (auto-assigns `parentId` on drop)
- `canvas-element.tsx` — renders each element type including resize handles & context menu
- Layer order = array index in `elements` (higher = on top); frames always render behind non-frames
- Frame children move with their parent frame; children are unparented when dragged outside

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
