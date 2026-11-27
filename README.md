# ⚡ Pulse — Collaborative Project Management Tool

> A collaborative, real-time project management tool inspired by **Linear**, **Trello**, and **Asana**. Built for high craft, low cognitive friction, and instantaneous multi-user synchronization.

![Pulse Linear Design](https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80)

---

## 🌟 Core Features

- **🔐 Full Authentication System**:
  - Secure registration & login with password hashing (`bcryptjs`) and JWT token authentication.
  - Multi-profile demo logins for 1-click team switching.
- **📁 Group Projects & Workspaces**:
  - Create and manage projects with custom keys (`PLS`, `PRJ`, `DEV`).
  - Add, invite, and manage team members with role-based access (`ADMIN`, `MEMBER`, `VIEWER`).
- **📋 Kanban Boards & Custom Columns**:
  - Drag-and-drop workflow (`Backlog`, `To Do`, `In Progress`, `In Review`, `Done`).
  - Fluid card physics using `@hello-pangea/dnd`.
  - Add custom columns on the fly.
- **🎯 Task Cards & Detail Drawer**:
  - Priority levels (`Urgent`, `High`, `Medium`, `Low`) with Linear-styled status badges.
  - Due dates, multiple assignees, markdown descriptions, task identifiers (`#PLS-1`).
  - Quick keyboard shortcut: Press <kbd>C</kbd> to open new task modal, <kbd>Esc</kbd> to close.
- **💬 In-Task Communication**:
  - Threaded comment section inside each task.
  - Author avatars, timestamps, and instant optimistic updates.
- **🔌 Real-Time Multi-User Sync (WebSockets)**:
  - Powered by `Socket.io` room partitioning (`project:${projectId}`).
  - Instant live synchronization across open browser tabs when peers drag cards or edit tasks.
  - Live active viewer presence pills in navigation.
- **🔔 Notification Center**:
  - Interactive top-nav bell with unread badge counter.
  - Alerts for task assignments and discussions with "Mark all read" capability.

---

## 🛠️ Tech Stack (Requested Architecture)

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | **React 18** (Vite) | Fast, responsive Single Page Application with optimized bundle splitting. |
| **Styling** | **Tailwind CSS** | Configured with exact design tokens from `awesome-design-md` (`linear.app`). |
| **Icons** | **Lucide React** | Clean, minimalist SVG icons. |
| **Backend** | **Express.js** + Node.js | Robust REST API endpoints & middleware. |
| **Real-Time** | **Socket.io** | Bidirectional WebSocket event gateway. |
| **Database** | **SQLite** via **Prisma ORM** | Zero-config embedded local database with relational schemas & migrations. |

---

## 🎨 Design System (`awesome-design-md`)

Crafted using the design language of `linear.app`:
- **Canvas**: `#010102` (deep dark surface)
- **Panels & Cards**: `#0f1011`, `#141516` (subtle charcoal elevation)
- **Hairline Borders**: `#23252a`, `#34343a`
- **Accent**: `#5e6ad2` (signature Linear lavender-blue)
- **Typography**: Inter with tight negative tracking on headlines.

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18+ or v24+
- **npm**: v9+

### 2. Run the Full-Stack Application

You can launch both server and client together with one command from the project root:

```bash
npm run dev
```

Or run them individually in separate terminals:

```bash
# Terminal 1 - Backend (Port 5000)
cd server
npm run dev

# Terminal 2 - Frontend (Port 5173)
cd client
npm run dev
```

Open your browser at: **[http://localhost:5173](http://localhost:5173)**

---

## 👥 Demo Accounts (Pre-Seeded)

The SQLite database is pre-seeded with sample team accounts (all use password: `password123`):

| Name | Email | Role |
| :--- | :--- | :--- |
| **Alex Rivera** | `alex@pulse.dev` | Project Admin |
| **Sarah Chen** | `sarah@pulse.dev` | Engineering Lead |
| **David Kim** | `david@pulse.dev` | Frontend Engineer |

*Tip: The Sign In page features **1-Click Quick Demo Login** buttons for instant testing without typing.*

---

## 🧪 Integration Verification

To run the automated backend test suite:

```bash
cd server
node test-api.js
```

All 8 integration test scenarios will execute and verify database persistence, JWT auth, Kanban drag-and-drop moves, and comments.
