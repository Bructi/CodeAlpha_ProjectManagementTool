# Project Context: Collaborative Project Management Tool (Pulse / Linear style)

## Overview
A real-time, collaborative project management tool inspired by Linear, Trello, and Asana. Designed for high craftsmanship, minimal cognitive friction, and real-time multiplayer updates.

## Core Features & Requirements
1. **Authentication & User Management**:
   - JWT-based auth with secure HTTP-only cookies / bearer tokens
   - User profile, avatar, role-based project access (Admin, Member, Viewer)
2. **Projects & Workspaces**:
   - Create, edit, and organize group projects
   - Project members invitation & management
3. **Boards & Columns (Workflow)**:
   - Kanban board (Backlog, To Do, In Progress, Review, Done) with custom column support
   - List view / Table view toggle
4. **Task Cards**:
   - Title, description (rich markdown / wysiwyg support), priority (Urgent, High, Medium, Low), status
   - Assignees (multi-assign or primary owner)
   - Due dates, tags/labels, attachments
   - Drag-and-drop reordering & column transitions
5. **Comments & Activity Stream**:
   - In-task communication thread
   - Mention system (@username)
   - Real-time comment updates
6. **Bonus: Real-Time Multi-user Sync & Notifications**:
   - WebSocket (Socket.io) bidirectional events: task movement, comment broadcast, user presence
   - In-app notification center (unread badges, toasts, sound toggles)

## Target Tech Stack (Locked by User Request)
- **Frontend**: React + Vite + Tailwind CSS + Lucide Icons + `@hello-pangea/dnd` (or `@dnd-kit`) + `socket.io-client` + `axios`.
- **Design Tokens**: Linear-inspired aesthetic (`awesome-design-md`: Deep dark canvas `#010102`, cards `#0f1011`, hairline `#23252a`, accent `#5e6ad2`, high-contrast text `#f7f8f8`).
- **Backend**: Express.js + `http` server + `socket.io` for WebSockets.
- **Database**: SQLite (via Prisma ORM / SQLite driver) for zero-friction local storage, relational integrity, foreign keys, and instant seeding.
- **Auth**: JWT with `bcryptjs` for secure password hashing and token authentication.
