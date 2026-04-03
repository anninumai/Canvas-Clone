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

### Timeline / Calendar
- Diagonal timeline from bottom-left (older) to top-right (newer)
- Gray dots mark months; zoom level changes granularity:
  - zoom < 0.12: year markers only
  - 0.12–1.5: month markers (default view)
  - zoom >= 1.5: day markers
- "Dream periods": selectable date ranges with titles (e.g., "summer in 2026")
- Calendar icon in top-right opens timeline management panel
- Year label in top-right corner shows current viewport year
- Coordinate system: `TIMELINE_BASE_YEAR=2026`, `MONTH_SPACING=400px`, offset at (-500, 1500)
- Period validation ensures end >= start; day clamped to valid range for month
- Stored in `whiteboard-timeline` localStorage key

### Frame-Period Linking
- Frames can be linked to timeline dream periods via `periodId` field on `FrameElement`
- When a frame is selected, a calendar icon button appears in the header
- Clicking it opens a dropdown showing all available dream periods
- Selecting a period sets the frame's title to the period's title and shows it in cyan with a calendar icon
- Border of linked frames gets a cyan tint
- Unlinking via red "Unlink" option in the dropdown reverts to normal frame
- Frame titles auto-sync when a linked period's title is changed (via useEffect in board.tsx)
- If a linked period is deleted, the frame's `periodId` is automatically cleared

### Timeline Tags
- Tags from goal page memos (#tag syntax) appear as suggestions in the tag bar
- Tag suggestion bar (top-left, next to "Infinite Board") shows # add button + tag pills
- Tags can be placed on the canvas by dragging from suggestion bar or via # keyboard shortcut
- Placed tags render as cyan pills on the canvas with drag-to-reposition
- Click a placed tag to see goal association dropdown or delete it
- Tags persist independently in `whiteboard-timeline-tags` localStorage key
- `TimelineTag`: `{id, tag, x, y, groupId: string|null}`
- `GoalTagInfo`: `{tag, groupId, groupTitle}` — derived from goal page memos
- `use-timeline-tags.ts` — hook for tag CRUD and goal data extraction
- `tag-suggestion-bar.tsx` — HUD component showing unplaced/viewport tags
- `timeline-tag-node.tsx` — canvas component for placed tags with drag + goal picker

### localStorage Keys
- `whiteboard-state` — board elements
- `whiteboard-groups` — image group metadata
- `whiteboard-goal-pages` — goal detail page data (memo, images, tags)
- `whiteboard-timeline` — timeline config (visibility, dream periods)
- `whiteboard-timeline-tags` — placed timeline tags

### Key Architecture
- `types.ts` — `BoardElement` union, `ImageGroup`, `GoalImage`, `GoalPageData`, `DreamPeriod`, `TimelineConfig` types; timeline coordinate helpers
- `use-board.ts` — board state hook with undo/redo (20 steps), safe localStorage save, group CRUD
- `use-timeline.ts` — timeline state hook (dream periods CRUD, visibility toggle)
- `use-goal-page.ts` — goal page state hook with memo, tags, images, filtering
- `canvas.tsx` — pointer events, drag/move/resize, frame containment, group movement
- `canvas-element.tsx` — renders elements with resize handles, context menu (Group/Ungroup)
- `group-title-box.tsx` — floating title box below grouped images, navigates to goal page on click
- `timeline-overlay.tsx` — renders diagonal timeline (line, dots, labels, period highlight) in canvas space
- `timeline-controls.tsx` — floating panel for managing dream periods (add/edit/delete)
- `goal.tsx` — goal detail page with memo, tag filtering, image canvas

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
