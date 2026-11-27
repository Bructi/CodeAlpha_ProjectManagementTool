# Project Context: Collaborative Project Management Tool (Pulse / Linear style)

## Overview
A real-time, collaborative project management tool inspired by Linear, Trello, and Asana. Designed for high craftsmanship, minimal cognitive friction, and real-time multiplayer updates.

## Core Features & Requirements
1. **Integrated AI Copilot (Powered by Google Gemini 2.0 Flash)**:
   - **Magic Sprint Creator**: Natural language feature requests to structured 3-5 tasks with assignees and column placements.
   - **AI Task Breakdown & Subtasks**: Auto-generate acceptance criteria and engineering checklists inside any task.
   - **AI In-Task Discussion Assistant**: Suggests technical solutions, explains risks, and summarizes team discussion threads.
   - **Executive Standup Briefing**: One-click sprint health, velocity, and blocker mitigation summaries.
   - **Pulse Copilot Chat**: Conversational assistant answering project questions.
2. **Authentication & User Management**:
   - 14 pre-seeded executive leadership and engineering profiles with Unsplash portraits.
   - JWT-based auth with bcrypt password encryption.
3. **Projects & Workspaces**:
   - Multi-project support (Pulse Core Platform, Mobile Companion, AI Neural Engine).
   - Role-based member management (Admin, Member).
4. **Kanban & Multi-View**:
   - Full-viewport grounded columns (Board View).
   - High-density List / Table View with instant filters and search.
   - Project Velocity Insights View.

## Target Tech Stack (Locked by User Request)
- **Frontend**: React + Vite + Tailwind CSS + Lucide Icons + `@hello-pangea/dnd` (or `@dnd-kit`) + `socket.io-client` + `axios`.
- **Design Tokens**: Linear-inspired aesthetic (`awesome-design-md`: Deep dark canvas `#010102`, cards `#0f1011`, hairline `#23252a`, accent `#5e6ad2`, high-contrast text `#f7f8f8`).
- **Backend**: Express.js + `http` server + `socket.io` for WebSockets.
- **Database**: SQLite (via Prisma ORM / SQLite driver) for zero-friction local storage, relational integrity, foreign keys, and instant seeding.
- **Auth**: JWT with `bcryptjs` for secure password hashing and token authentication.
