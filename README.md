# Circle Social Network

Circle is a Facebook-like social network built with a Go backend, SQLite, WebSockets, and a React frontend.

## Backend Architecture

The backend is separated into three major parts:

- `backend/cmd/server`: the executable entry point that starts the HTTP server.
- `backend/app`: application wiring, HTTP routes, middleware, and feature handlers.
- `backend/db`: SQLite connection setup and ordered migrations.

## Requirements

- Docker Desktop or Docker Engine with Docker Compose
- Go 1.24 or newer
- Node.js and npm

## Run With Docker

From the project root:

```bash
docker compose up --build
```

Open the app at:

```text
http://localhost:5173
```

The backend health check is available at:

```text
http://localhost:8080/health
```

Stop the containers with:

```bash
docker compose down
```

SQLite data and uploaded images are stored in Docker volumes and remain available after restarting the containers.

### Inspect the Docker database

The backend image includes the SQLite command-line tool. While the Docker application is running, open the active database with:

```bash
docker compose exec backend sqlite3 /data/social-network.db
```

Inside SQLite, list the tables with:

```sql
.tables
```

## Run Locally

Open two terminals from the project root.

### 1. Start the backend

```bash
go run ./backend/cmd/server
```

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the app at:

```text
http://localhost:5173
```

The SQLite database and migrations are created automatically when the backend starts.

### Inspect the local database

While the local backend is running, open another terminal from the project root:

```bash
sqlite3 social-network.db
```

## Build Checks

```bash
go test ./...
cd frontend
npm run build
```
