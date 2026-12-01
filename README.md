<div align="center">

# 📐 Pulse — Architectural Project Management Workspace

**A real-time, keyboard-first collaborative project management platform built with a Swiss Drafting Precision interface, Gemini 2.5 Flash AI Copilot, and live Socket.io synchronization.**

[![GitHub Repository](https://img.shields.io/badge/GitHub-Bructi%2FCodeAlpha__ProjectManagementTool-141413?style=for-the-badge&logo=github&logoColor=FFFFFF)](https://github.com/Bructi/CodeAlpha_ProjectManagementTool)
[![GitHub Stars](https://img.shields.io/github/stars/Bructi/CodeAlpha_ProjectManagementTool?style=for-the-badge&color=E04E2A&logo=github)](https://github.com/Bructi/CodeAlpha_ProjectManagementTool/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/Bructi/CodeAlpha_ProjectManagementTool?style=for-the-badge&color=141413&logo=github)](https://github.com/Bructi/CodeAlpha_ProjectManagementTool/network/members)

[![React 18](https://img.shields.io/badge/React-18.3-141413?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-141413?style=flat-square&logo=vite&logoColor=646CFF)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-141413?style=flat-square&logo=tailwindcss&logoColor=38B2AC)](https://tailwindcss.com/)
[![Express.js](https://img.shields.io/badge/Express-4.x-141413?style=flat-square&logo=express&logoColor=FFFFFF)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma_ORM-SQLite-141413?style=flat-square&logo=prisma&logoColor=2D3748)](https://www.prisma.io/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.7-141413?style=flat-square&logo=socketdotio&logoColor=FFFFFF)](https://socket.io/)
[![Gemini 2.5 Flash](https://img.shields.io/badge/Gemini-2.5_Flash-E04E2A?style=flat-square&logo=googlegemini&logoColor=FFFFFF)](https://ai.google.dev/)

<p>
  <a href="#-overview">Overview</a> •
  <a href="#-design-system--swiss-drafting-precision">Design System</a> •
  <a href="#-core--power-features">Features</a> •
  <a href="#-keyboard-shortcuts">Shortcuts</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-api--realtime-overview">API Reference</a>
</p>

</div>

---

## ✨ Overview

**Pulse** replaces generic dark-mode SaaS templates with a warm **Swiss Drafting Precision** studio aesthetic—built for engineering teams that value legibility, keyboard speed, and real execution workflows.

From cross-project personal focus triage (**My Work**) to cycle-protected **Task Dependencies**, live **Time Tracking**, **Saved Views**, **Bulk Operations**, and an embedded **Gemini 2.5 Flash Copilot**, every interaction is backed by relational SQLite persistence and real-time WebSocket rooms.

> **Repository**: [https://github.com/Bructi/CodeAlpha_ProjectManagementTool](https://github.com/Bructi/CodeAlpha_ProjectManagementTool)

---

## 🎨 Design System — *Swiss Drafting Precision*

| Token | Hex | Role |
| :--- | :--- | :--- |
| **Warm Drafting Paper** | `#F7F6F2` | Primary application canvas |
| **Crisp Sheet** | `#FFFFFF` | Elevated cards, drawers, modals, and command surfaces |
| **Recessed Well** | `#EFECE6` | Kanban column tracks and secondary containers |
| **Structural Hairline** | `#E2DFD7` | 1px architectural borders and grid dividers |
| **Architectural Carbon** | `#141413` | High-contrast primary typography |
| **Signal Vermilion** | `#E04E2A` | Primary CTAs, active tabs, and urgent indicators |
| **Blueprint Cobalt** | `#1D4ED8` | Active in-progress states |
| **Drafting Green** | `#15803D` | Completion, velocity progress, and live presence |

- **Typography**: [`Instrument Sans`](https://fonts.google.com/specimen/Instrument+Sans) for crisp UI hierarchy + [`JetBrains Mono`](https://fonts.google.com/specimen/JetBrains+Mono) (`tabular-nums`) for issue keys (`PLS-1`), story points, timers, and shortcut badges.

---

## 🚀 Core & Power Features

### 1. 🗂️ Five Purpose-Built Workspace Views
| View | Purpose |
| :--- | :--- |
| **My Work** | Cross-project personal focus inbox grouped by **Overdue**, **Urgent & High**, **In Progress**, **Upcoming**, and **Completed** with 1-click column transitions. |
| **Board** | Fluid drag-and-drop Kanban columns (`@hello-pangea/dnd`) with custom column creation, label chips, subtask progress, blocker badges, and time-logged pills. |
| **List** | High-density sortable table with **multi-select checkboxes**, a floating **Bulk Actions** bar (column, priority, sprint, delete), and **1-click CSV / JSON export**. |
| **Matrix** | Priority quadrants (`Urgent` / `High` / `Medium` / `Low`) paired with an assignee workload matrix for instant bottleneck spotting. |
| **Insights & Cycles** | Sprint/Cycle lifecycle management (`PLANNED`, `ACTIVE`, `COMPLETED`), label manager, story point velocity metrics, and live project activity log. |

### 2. 🔍 Split-Pane Task Inspector Drawer
- Docked `480px` inspector keeps your board visible while editing:
  - **Subtasks Checklist**: Add, toggle, reorder, delete, or AI-generate engineering checklists.
  - **Task Dependencies**: Link `Blocked By` / `Blocking` tasks with **server-side BFS cycle detection** and clear blocker indicators.
  - **Live Time Tracking & Worklogs**: Built-in **Start / Pause / Stop & Log** timer, manual minute logging with notes, and `estimatedMinutes` tracking.
  - **Labels, Story Points & Cycles**: Assign Fibonacci story points (`1, 2, 3, 5, 8`), custom colored labels, sprints, and multiple collaborators.
  - **Comments & Activity Log**: Real-time threaded discussions alongside an automatic audit trail.

### 3. 🤖 Gemini 2.5 Flash AI Copilot
- **Copilot Chat**: Context-aware assistant with live visibility into columns, tasks, deadlines, and team workload.
- **Team Workload Analysis**: Evaluates sprint fairness, idle capacity, and bottlenecks across team members.
- **Sprint Generator**: Converts natural-language feature specs into structured tasks with suggested assignees and columns.
- **Executive Briefing**: One-click sprint health, velocity, and risk summary.
- **In-Task Assistance**: Generate technical task breakdowns and draft discussion replies directly inside the inspector.

### 4. 👤 User Profile, Availability & Security
- **Profile & Security Modal**: Accessible from the user menu—upload custom avatars (validated non-SVG base64 up to 500 KB or `http(s)://` URL), edit bio, job title, department, location, timezone, and skill tags.
- **Live Availability States**: Toggle between `AVAILABLE`, `FOCUS`, `MEETING`, and `OOO`.
- **Personal Stats & Password Security**: View assigned/completed tasks, active projects, and total logged minutes, or update passwords with `bcryptjs` verification.

### 5. 💾 Saved Views & Real-Time Socket.io Sync
- Persist custom filter combinations (`search`, `sprint`, `label`, `priority`) per project in SQLite (`SavedView`) and switch in 1 click.
- Bidirectional `Socket.io` rooms (`project:${projectId}`, `task:${taskId}`) broadcast task moves, subtasks, dependencies, time logs, sprints, labels, bulk updates, and live presence avatars.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| <kbd>⌘K</kbd> / <kbd>Ctrl+K</kbd> | Open **Command Palette** (fuzzy-search tasks, views, saved views, projects & actions) |
| <kbd>C</kbd> | Open **Create Task** modal |
| <kbd>↑</kbd> / <kbd>↓</kbd> & <kbd>↵</kbd> | Navigate and execute items inside Command Palette |
| <kbd>Esc</kbd> | Close active drawer, modal, or Command Palette |

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Client["React 18 + Vite + Tailwind (Port 5173)"]
        UI["5 Workspace Views + Command Palette"]
        Drawer["Split-Pane Task Inspector + Live Timer"]
        Profile["Profile & Security Modal"]
        SocketC["Socket.io Client"]
    end

    subgraph Server["Express.js + Socket.io (Port 5000)"]
        Auth["/api/auth (JWT + bcrypt + Profile)"]
        Projects["/api/projects (Sprints, Labels, Views, Activity)"]
        Tasks["/api/tasks (My Work, Bulk, Deps, Subtasks, TimeLogs)"]
        AI["/api/ai (Gemini 2.5 Flash Service)"]
        SocketS["Socket.io Room Gateway"]
    end

    DB[("SQLite via Prisma ORM")]

    UI -->|REST / Axios| Auth
    UI -->|REST / Axios| Projects
    Drawer -->|REST / Axios| Tasks
    Profile -->|REST / Axios| Auth
    UI -->|REST / Axios| AI
    SocketC <-->|WebSockets| SocketS
    Auth --> DB
    Projects --> DB
    Tasks --> DB
```

---

## 📁 Project Structure

```text
CodeAlpha_ProjectManagementTool/
├── client/                         # React 18 + Vite + Tailwind CSS SPA
│   ├── src/
│   │   ├── api/                    # Axios client with JWT interceptors
│   │   ├── components/             # KanbanBoard, ListView, MatrixView, MyWorkView,
│   │   │                           # InsightsView, TaskInspectorDrawer, CommandPalette,
│   │   │                           # AiCopilotModal, ProfileModal, Navbar, etc.
│   │   ├── context/                # AuthContext, SocketContext, ToastContext
│   │   └── pages/                  # AuthPage (architectural split-panel login)
│   └── tailwind.config.js          # Swiss Drafting Precision design tokens
├── server/                         # Express.js + Prisma + Socket.io backend
│   ├── prisma/
│   │   └── schema.prisma           # Relational SQLite schema
│   └── src/
│       ├── middleware/             # JWT authentication middleware
│       ├── routes/                 # auth, projects, sprints, columns, tasks, comments, notifications, ai
│       ├── services/               # Gemini 2.5 Flash AI service & activity logger
│       ├── seed.js                 # Database seeder (14 team profiles, projects, tasks, sprints)
│       └── socket.js               # Socket.io room & presence manager
└── package.json                    # Monorepo scripts (dev, build, install:all)
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | **React 18** + **Vite 5** | Fast SPA with modular views, contexts, and toast notifications |
| **Styling** | **Tailwind CSS 3.4** | Swiss Drafting Precision design tokens & `tabular-nums` typography |
| **Drag & Drop** | **@hello-pangea/dnd** | Smooth Kanban column and card reordering |
| **Icons** | **Lucide React** | Crisp architectural SVG iconography |
| **Backend** | **Express.js** + **Node.js** | REST API with project-membership authorization & validation |
| **Real-Time** | **Socket.io 4.7** | Room-scoped live updates and peer presence |
| **Database** | **SQLite** + **Prisma ORM** | Relational schema (`User`, `Project`, `Sprint`, `Task`, `Subtask`, `TaskDependency`, `TimeLog`, `SavedView`, `Label`, `ActivityLog`) |
| **AI Engine** | **Google Gemini 2.5 Flash** | Copilot chat, sprint generation, briefings, smart assign & breakdowns |

---

## 🚦 Getting Started

### 1. Prerequisites
- **Node.js** v18+ (tested on v24)
- **npm** v9+

### 2. Clone & Install
```bash
git clone https://github.com/Bructi/CodeAlpha_ProjectManagementTool.git
cd CodeAlpha_ProjectManagementTool

# Install root, server, and client dependencies
npm run install:all
```

### 3. Initialize Database
```bash
cd server
npx prisma db push
node src/seed.js
cd ..
```

### 4. Configure Environment
Create `server/.env` (never commit secrets):
```env
PORT=5000
JWT_SECRET=your_secure_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

### 5. Run Full-Stack App
```bash
npm run dev
```
- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:5000](http://localhost:5000)

---

## 🔌 API & Realtime Overview

| Group | Key Endpoints |
| :--- | :--- |
| **Auth & Profile** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/profile`, `PATCH /api/auth/password`, `GET /api/auth/users` |
| **Projects & Views** | `GET/POST /api/projects`, `GET /api/projects/:id`, `POST /api/projects/:id/members`, `GET/POST/DELETE /api/projects/:id/labels`, `GET /api/projects/:id/activity`, `GET/POST/DELETE /api/projects/:id/views` |
| **Sprints** | `GET/POST /api/sprints`, `PATCH/DELETE /api/sprints/:id` |
| **Tasks & Execution** | `GET /api/tasks/my-work`, `POST /api/tasks/bulk`, `POST/GET/PATCH/DELETE /api/tasks/:id`, `POST /api/tasks/move`, `POST/PATCH/DELETE /api/tasks/:taskId/subtasks`, `POST/DELETE /api/tasks/:id/dependencies`, `POST/DELETE /api/tasks/:id/timelogs` |
| **AI Copilot** | `POST /api/ai/chat`, `POST /api/ai/task-breakdown`, `POST /api/ai/magic-tasks`, `POST /api/ai/project-briefing`, `POST /api/ai/task-assistant`, `POST /api/ai/smart-assign`, `POST /api/ai/workload-analysis` |
| **Socket.io Events** | `task_created`, `task_updated`, `task_moved`, `task_deleted`, `tasks_bulk_updated`, `subtask_updated`, `sprint_created`, `sprint_updated`, `sprint_deleted`, `label_created`, `label_deleted`, `activity_logged`, `comment_added`, `presence_update` |

---

## 👥 Pre-Seeded Demo Accounts

All pre-seeded accounts use password `password123` (plus **1-Click Quick Demo Login** buttons on the Sign In page):

| Name | Email | Role |
| :--- | :--- | :--- |
| **Alex Rivera** | `alex@pulse.dev` | Project Admin |
| **Sarah Chen** | `sarah@pulse.dev` | Engineering Lead |
| **David Kim** | `david@pulse.dev` | Frontend Engineer |

---

## 🧪 Verification & Testing

```bash
# 1. Build frontend production bundle
npm run build

# 2. Run backend API integration tests (requires server running on port 5000)
cd server
node test-api.js
```

---

<div align="center">

Built with precision · **[github.com/Bructi/CodeAlpha_ProjectManagementTool](https://github.com/Bructi/CodeAlpha_ProjectManagementTool)**

</div>
