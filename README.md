# 🐛 Bug Tracker

A minimal but polished full-stack bug tracker built with TypeScript, React, and Express.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![Express](https://img.shields.io/badge/Express-000000?style=flat&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat&logo=prisma&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)

## ✨ Features

- **Kanban-style board** - View issues organized by status (Open, In Progress, Done)
- **One-click status changes** - Quickly move issues between columns
- **Create issues** - Simple modal form with validation
- **Real-time updates** - Optimistic UI updates for instant feedback
- **Responsive design** - Works on desktop and mobile

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (React)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ Components  │  │   Hooks     │  │      API Client         │  │
│  │  - Header   │  │ useIssues   │  │  (React Query + fetch)  │  │
│  │  - Board    │  │ useCreate   │  │                         │  │
│  │  - Cards    │  │ useUpdate   │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │ HTTP
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Backend (Express)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ Controllers │→ │  Services   │→ │     Repositories        │  │
│  │ (HTTP layer)│  │(Business    │  │   (Data access)         │  │
│  │             │  │  logic)     │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │ Prisma ORM
                              ▼
                    ┌─────────────────┐
                    │     SQLite      │
                    │    Database     │
                    └─────────────────┘
```

### Why This Architecture?

- **Layered backend** - Clear separation between HTTP handling, business logic, and data access. Makes testing and maintenance easier.
- **React Query** - Handles caching, loading states, and optimistic updates. No need for Redux.
- **Prisma** - Type-safe database access that catches errors at compile time.
- **Monorepo** - Shared tooling and simple dependency management with pnpm workspaces.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/tiny-bug-tracker.git
cd tiny-bug-tracker

# Install dependencies
pnpm install

# Approve build scripts (for Prisma and esbuild)
pnpm approve-builds

# Setup the database
cd packages/backend
npx prisma migrate dev --name init
cd ../..
```

### Running Locally

**Option 1: Run both servers (recommended for development)**

```bash
# Terminal 1 - Backend
cd packages/backend
pnpm dev

# Terminal 2 - Frontend
cd packages/frontend
pnpm dev
```

**Option 2: From root (parallel)**

```bash
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000)

## 📡 API Reference

Base URL: `http://localhost:3001/api`

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/issues` | Create a new issue |
| `GET` | `/issues` | List all issues |
| `GET` | `/issues?status=open` | Filter issues by status |
| `GET` | `/issues/:id` | Get a single issue |
| `PATCH` | `/issues/:id` | Update an issue |
| `DELETE` | `/issues/:id` | Delete an issue |

### Example Requests

**Create an issue:**
```bash
curl -X POST http://localhost:3001/api/issues \
  -H "Content-Type: application/json" \
  -d '{"title": "Fix login bug", "description": "Users cannot log in on mobile"}'
```

**Update status:**
```bash
curl -X PATCH http://localhost:3001/api/issues/abc123 \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress"}'
```

**List open issues:**
```bash
curl http://localhost:3001/api/issues?status=open
```

### Issue Schema

```typescript
interface Issue {
  id: string;           // CUID
  title: string;        // Required, max 200 chars
  description: string;  // Optional, max 2000 chars
  status: 'open' | 'in_progress' | 'done';
  createdAt: string;    // ISO timestamp
  updatedAt: string;    // ISO timestamp
}
```

## 📁 Project Structure

```
tiny-bug-tracker/
├── packages/
│   ├── backend/               # Express API
│   │   ├── src/
│   │   │   ├── controllers/   # HTTP request handlers
│   │   │   ├── services/      # Business logic
│   │   │   ├── repositories/  # Database operations
│   │   │   ├── models/        # TypeScript types & Zod schemas
│   │   │   ├── middleware/    # Error handling, logging
│   │   │   ├── routes/        # API route definitions
│   │   │   └── server.ts      # Entry point
│   │   └── prisma/
│   │       └── schema.prisma  # Database schema
│   │
│   └── frontend/              # React app
│       └── src/
│           ├── components/    # UI components
│           ├── hooks/         # React Query hooks
│           ├── api/           # API client
│           └── types/         # TypeScript types
│
├── package.json               # Workspace root
├── pnpm-workspace.yaml        # Monorepo config
└── README.md
```

## 🎯 Sample Workflow

1. **Open the app** at http://localhost:3000
2. **Create an issue** by clicking "New Issue" button
3. **Enter a title** like "Fix authentication timeout"
4. **Add a description** (optional) with more details
5. **Click Create** - the issue appears in the "Open" column
6. **Change status** using the dropdown on the card
7. **Move to Done** when completed

## ⚠️ Known Limitations

These are intentional trade-offs for a portfolio piece:

| Limitation | Reason |
|------------|--------|
| **No authentication** | Out of scope for a minimal demo |
| **Single user** | No need for auth means no multi-user |
| **No pagination** | Suitable for small datasets (<100 issues) |
| **SQLite only** | Zero-config, perfect for local/demo use |
| **No file attachments** | Keeps scope minimal |
| **No due dates/priorities** | Could be added, but minimal first |
| **No tests** | Demo scope - production would include Jest, Supertest, Playwright |

## 🔮 Future Enhancements

If I were to extend this project:

- [ ] **User authentication** (JWT + refresh tokens)
- [ ] **Real-time updates** (WebSocket/SSE)
- [ ] **Drag-and-drop** (react-beautiful-dnd)
- [ ] **Search and filters** (full-text search)
- [ ] **Comments on issues**
- [ ] **Priority levels** (low, medium, high, critical)
- [ ] **Due dates** with overdue highlighting
- [ ] **Labels/tags** for categorization
- [ ] **Keyboard shortcuts** (press 'n' for new issue)
- [ ] **Dark mode**

## 🛠️ Tech Stack

| Layer | Technology | Why? |
|-------|------------|------|
| **Language** | TypeScript | Type safety, better DX, fewer bugs |
| **Frontend** | React 18 | Industry standard, great ecosystem |
| **Styling** | Tailwind CSS | Rapid development, consistent design |
| **State** | React Query | Caching, optimistic updates, no boilerplate |
| **Backend** | Express | Simple, well-documented, flexible |
| **ORM** | Prisma | Type-safe queries, great migrations |
| **Database** | SQLite | Zero-config, portable, sufficient for demo |
| **Validation** | Zod | Runtime type checking, great TS integration |
| **Build** | Vite | Fast HMR, modern bundling |
| **Monorepo** | pnpm workspaces | Efficient, simple, no extra tooling |

## 🧪 Development Decisions

### Why not Redux?
React Query handles server state perfectly. Local UI state (modal open/close) is simple enough for useState. Redux would be overkill.

### Why SQLite over PostgreSQL?
For a portfolio demo, zero-config matters. SQLite runs anywhere without setup. The Prisma schema can be switched to Postgres with one line change.

### Why Express over Fastify/Hono?
Express is still the most widely used and understood. For a simple CRUD API, performance differences are negligible.

### Why a monorepo?
Shared TypeScript configs, easier dependency management, and demonstrates understanding of modern project organization.

## 📄 License

MIT

---

Built with ☕ and TypeScript
