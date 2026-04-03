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

Frontend-only whiteboard app (Miro/FigJam inspired) built with React + Vite + wouter. All state persists via localStorage.

### Routes
- `/` — Main board (infinite canvas)
- `/goal/:groupId` — Goal detail page (clicked from group title box)

### Element Types
- **Sticky notes** — colored sticky notes with editable text
- **Text** — free text labels
- **Shapes** — rectangle, ellipse, diamond, line
- **Images** — inserted via toolbar, drag & drop, or clipboard paste; supports captions with customizable colors
- **Frames** — container boxes with editable titles; elements placed inside become children and move with the frame

### Image Grouping
- Select multiple elements → right-click → "Group" (or Ctrl+G)
- Groups display a colored title box below the grouped images (editable, color-changeable)
- Click a title box with text to navigate to the goal detail page
- Right-click → "Ungroup" to dissolve a group

### Goal Detail Page
- Accessed by clicking a group's title box on the main board
- Top: title box (with group color), star button, back button
- Left panel: memo textarea where `#tag` syntax creates tags
- Tags extracted from memo are displayed as filter pills below the title
- Right panel: free-form image canvas (drag & drop, clipboard paste)
- Images can be tagged with #tags from the memo
- Clicking a tag filters to show only images with that tag
- Dragging images in while a tag is selected auto-tags them
- Data stored in `whiteboard-goal-pages` localStorage key

### localStorage Keys
- `whiteboard-state` — board elements
- `whiteboard-groups` — image group metadata
- `whiteboard-goal-pages` — goal detail page data (memo, images, tags)

### Key Architecture
- `types.ts` — `BoardElement` union, `ImageGroup`, `GoalImage`, `GoalPageData` types
- `use-board.ts` — board state hook with undo/redo (20 steps), safe localStorage save, group CRUD
- `use-goal-page.ts` — goal page state hook with memo, tags, images, filtering
- `canvas.tsx` — pointer events, drag/move/resize, frame containment, group movement
- `canvas-element.tsx` — renders elements with resize handles, context menu (Group/Ungroup)
- `group-title-box.tsx` — floating title box below grouped images, navigates to goal page on click
- `goal.tsx` — goal detail page with memo, tag filtering, image canvas

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
