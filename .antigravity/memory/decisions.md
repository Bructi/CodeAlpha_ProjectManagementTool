# Architectural & Design Decisions

## 1. Design Direction: Nordic Studio Light Theme (`frontend-design`, `awesome-design-md`, `motion-foundations`)
- **Theme**: Clean, architectural Light Theme.
- **Palette**:
  - Canvas: `#f8fafc` (Ultra clean slate paper)
  - Cards & Panels: `#ffffff` with razor-thin `#e2e8f0` hairline borders
  - Brand Accent: `#4f46e5` (Royal Indigo / Electric Iris)
  - Semantics: Emerald `#0d9488` for done/success, Amber `#d97706` for medium/high, Crimson `#e11d48` for urgent.
  - Ink: High-contrast `#0f172a` for crisp legibility.
- **Viewport Layout**: Full viewport height columns (`h-[calc(100vh-10.5rem)]`) preventing bottom voids, plus multi-view support (Kanban Board ⇄ List View ⇄ Insights View).
- **Motion**: 180ms cubic-bezier(0.22, 1, 0.36, 1) spring-like hover elevation and fluid drag-and-drop feedback.

## 2. Full-Stack Architecture (React + Express + SQLite)
- **Client**: React (Vite) + Tailwind CSS + Lucide Icons.
- **Server**: Express.js + Socket.io HTTP server for REST endpoints and live bidirectional WebSocket sync.
- **Database**: SQLite via Prisma ORM (`file:./dev.db`), ensuring reliable precompiled binaries on Windows Node 24 without C++ compilation requirements.
- **Real-Time Engine**: Socket.io broadcasting rooms for `project:${projectId}` to sync task moves, new comments, and live active users.

## 3. Data Integrity & Authorization
- Workspace/Project scoped access control.
- Optimistic UI updates on task drag-and-drop with rollback on server failure.
