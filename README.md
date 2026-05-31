# Circle Social Network

Circle is a Facebook-like social network built with a Go backend, SQLite, WebSockets, and a React frontend.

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

If either port is already in use, set alternate host ports before starting:

```powershell
$env:FRONTEND_PORT="15173"
$env:BACKEND_PORT="18080"
docker compose up --build
```

Stop the containers with:

```bash
docker compose down
```

SQLite data and uploaded images are stored in Docker volumes and remain available after restarting the containers.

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

## Build Checks

```bash
go build ./...
cd frontend
npm run build
npm run lint
```
