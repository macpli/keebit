# Keebit

![Keebit banner](image.png)

Keebit is a full-stack web application designed for custom mechanical keyboard enthusiasts. It lets users catalog keyboards, switches, PCBs, plates, stabilizers, and custom parts, preview supported items in interactive 3D, share public collections in a community feed, and use AI tools for component detection and build suggestions.

![Collection view with interactive 3D switch viewer](docs/collection-preview.png)

## Features

- **Collection Management**: Create, edit, and delete collections with optional cover images, toggle **Public / Private** visibility, and search, filter, or sort collections from the dashboard.
- **Item & Container Management**: Organize items inside containers or as ungrouped entries, attach custom key-value metadata (`additional_data`), and define custom item types.
- **Interactive 3D Model Viewer**: Preview default item types (`Keyboard`, `Switch`, `PCB`, `Plate`, `Stabilizers`) as interactive `.glb` 3D models with material color customization, or toggle to uploaded item photos.
- **Community Feed & User Profiles**:
  - Browse public collections sorted newest-first with real item summaries and clickable links to builders and collections.
  - Customize your profile (display name, username, bio, location, website, and keyboard preferences) via the **Edit Profile** dialog.
  - **Follow / Unfollow** other builders and access them directly from the sidebar **Following** list.
- **AI Toolbox (`/toolbox`)**:
  - **Component Detection**: Runs OpenAI CLIP (`ViT-B/32`) locally on CPU inside the companion `keebit-ai-api` container to classify uploaded keyboard/component photos and add detected parts straight to a collection.
  - **AI Build Assistant**: Generates tailored keyboard builds by layout, switch type, sound profile, and budget, with one-click **Create Collection** to turn a suggested build into a new collection with all 5 components. Supports any OpenAI-compatible endpoint (e.g. local Ollama, Groq, OpenRouter) and automatically falls back to a local mock mode when no API key is configured.
  - **Switch Recommender**: Filter a built-in switch catalog by switch type, actuation force, and sound profile.
- **User Authentication**: Email and password registration & login using `bcrypt` hashing and stateless JWT sessions via NextAuth.js v5 (Credentials provider).

## Tech Stack

- **Frontend & Full-Stack Framework**: Next.js 15 (App Router, standalone output), React 19, TypeScript, Tailwind CSS, shadcn/ui (Radix UI)
- **3D Rendering**: Three.js, `@react-three/fiber`, `@react-three/drei`
- **Database**: PostgreSQL 16 (`pg` connection pool, SQL schema & seed scripts in `db/`)
- **Authentication**: NextAuth.js v5 (`next-auth@5.0.0-beta.25`) — Credentials provider + JWT sessions
- **Companion AI Service**: [keebit-ai-api](https://github.com/macpli/keebit-ai-api) — Python 3.11, Flask, Gunicorn, PyTorch (CPU), OpenAI CLIP (`ViT-B/32`)
- **Containerization**: Docker & Docker Compose

## Architecture & Container Flow

The Docker Compose stack runs three containers over an internal bridge network so the browser only talks to Next.js on port `3000`, while AI requests are proxied server-side through `/api/ai/*`:

```mermaid
flowchart LR
    Browser["Browser (http://localhost:3000)"]

    subgraph Docker["Docker Compose Stack"]
        Web["keebit-web (Next.js 15 :3000) - UI, Server Actions, JWT Auth, /api/ai/* Proxy"]
        DB["keebit-db (PostgreSQL 16 :5432) - db/schema.sql + db/seed.sql"]
        AI["keebit-ai-api (Flask + Gunicorn :5000) - CLIP ViT-B/32 and /suggest-build"]
        VolDB[("Volume: keebit_pgdata")]
        VolCLIP[("Volume: keebit_clip_cache")]
    end

    LLM["Optional LLM (Ollama, Groq, OpenRouter, or Mock Fallback)"]

    Browser -->|"HTTP :3000"| Web
    Web -->|"SQL (pg Pool)"| DB
    Web -->|"/api/ai/* internal proxy"| AI
    DB --- VolDB
    AI --- VolCLIP
    AI -.->|"OpenAI-compatible /v1/chat/completions"| LLM
```

| Service | Container | Port | Purpose |
|---|---|---|---|
| `web` | `keebit-web` | `3000` | Next.js 15 app + server-side `/api/ai/*` proxy |
| `db` | `keebit-db` | `5432` | PostgreSQL 16 initialized automatically from `db/schema.sql` and `db/seed.sql` |
| `ai-api` | `keebit-ai-api` | `5000` | Flask + Gunicorn service providing `/classify`, `/suggest-build`, and `/health` |

## Getting Started (Docker)

### Prerequisites

- Docker & Docker Compose v2+
- Both repositories cloned side-by-side (or configure `AI_API_CONTEXT` in `.env`):

```bash
git clone https://github.com/macpli/keebit.git
git clone https://github.com/macpli/keebit-ai-api.git
```

### Quick Start

```bash
cd keebit
./start.sh
```

`start.sh` automatically copies `.env.example` to `.env`, generates a random `AUTH_SECRET`, and runs `docker compose up --build`.

Once all services are healthy, open **http://localhost:3000**.

### Demo Accounts

The database seed (`db/seed.sql`) preloads the 5 default item types, sample collections, containers, and items covering all 3D models, along with two ready-to-use accounts:

| Email | Password |
|---|---|
| `demo@keebit.local` | `keebit123` |
| `alex@keebit.local` | `keebit123` |

### Useful Commands

```bash
# Start in detached (background) mode
./start.sh -d

# Reset PostgreSQL volume and re-run schema + demo seed
./start.sh --reset-db -d

# Stop containers (keeps database and CLIP model cache)
docker compose down
```

## Configuration

Environment variables are configured in `.env` (see [.env.example](.env.example)):

| Variable | Default | Description |
|---|---|---|
| `DATABASE_USER` | `keebit` | PostgreSQL username |
| `DATABASE_PASSWORD` | `keebit_dev_password` | PostgreSQL password |
| `DATABASE_NAME` | `keebit` | PostgreSQL database name |
| `DATABASE_HOST_PORT` | `5432` | Host port mapped to PostgreSQL |
| `WEB_HOST_PORT` | `3000` | Host port mapped to Next.js |
| `AUTH_URL` | `http://localhost:3000` | Canonical app URL for NextAuth |
| `AUTH_SECRET` | *(auto-generated)* | Secret used to encrypt JWT session cookies |
| `AI_API_CONTEXT` | `../keebit-ai-api` | Build context path to the `keebit-ai-api` repository |
| `AI_API_HOST_PORT` | `5000` | Host port mapped to `keebit-ai-api` |
| `LLM_MODE` | `auto` | `auto` (live LLM if configured, else mock), `mock`, or `openai` |
| `LLM_BASE_URL` | *(empty)* | Optional OpenAI-compatible API base URL for `/suggest-build` |
| `LLM_API_KEY` | *(empty)* | Optional API key for the configured LLM provider |
| `LLM_MODEL` | `mistralai/Mixtral-8x7B-Instruct-v0.1` | Model name passed to the LLM endpoint |

### Connecting a Live LLM (Optional)

By default (`LLM_MODE=auto` with no key), `/classify` runs real CLIP locally while `/suggest-build` returns preference-aware mock builds. To use a live LLM, set the following in `.env` and restart `ai-api`:

```env
# Example: Local Ollama running on host
LLM_MODE=auto
LLM_BASE_URL=http://host.docker.internal:11434/v1
LLM_MODEL=llama3.2:3b

# Example: Groq / OpenRouter / OpenAI
# LLM_BASE_URL=https://api.groq.com/openai/v1
# LLM_API_KEY=your_api_key
# LLM_MODEL=llama-3.3-70b-versatile
```

```bash
docker compose up -d ai-api
```

## Production Readiness Note

The included Docker setup is designed for **local development, demos, documentation, or small trusted groups**. Before exposing an instance to open public registration on the internet, it is recommended to:

- Upgrade `next` and `react` to the latest patched releases.
- Enforce ownership checks across all item/container server actions and add rate limiting on auth & AI endpoints.
- Add pagination to the public feed and move user-uploaded images from PostgreSQL Base64 columns to external Object Storage (S3 / R2 / MinIO).
- Separate demo accounts from required default `item_types` in `db/seed.sql`.
