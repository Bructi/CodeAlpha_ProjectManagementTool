# Architectural & Design Decisions

## 1. Design Direction: Linear Craftsmanship (`awesome-design-md`)
- **Aesthetic**: Deep dark canvas (`#010102`), charcoal container panels (`#0f1011`, `#141516`), hairline borders (`#23252a`), accent lavender (`#5e6ad2`).
- **Typography**: Inter / SF Pro Display font scale with tight letter spacing for headers.
- **Anti-bloat**: Avoid decorative glow, bloated cards, or excessive gradients. Focus on data density, clean status badges, keyboard navigation, and ultra-crisp interactions.

## 2. Full-Stack Architecture (React + Express + SQLite)
- **Client**: React (Vite) + Tailwind CSS + Lucide Icons.
- **Server**: Express.js + Socket.io HTTP server for REST endpoints and live bidirectional WebSocket sync.
- **Database**: SQLite via Prisma ORM (`file:./dev.db`), ensuring reliable precompiled binaries on Windows Node 24 without C++ compilation requirements.
- **Real-Time Engine**: Socket.io broadcasting rooms for `project:${projectId}` to sync task moves, new comments, and live active users.

## 3. Data Integrity & Authorization
- Workspace/Project scoped access control.
- Optimistic UI updates on task drag-and-drop with rollback on server failure.
