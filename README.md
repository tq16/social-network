# Circle Social Network

Circle is a Facebook-like social network built with a Go backend, SQLite, WebSockets, and a React frontend.

## Requirements

- Docker Desktop or Docker Engine with Docker Compose
- Go 1.24 or newer
- Node.js and npm

## Run With Docker

Docker Compose starts the backend and frontend together.

From the project root:

```bash
docker compose up --build
```

Open the app at:

```text
http://localhost:5173
```

The backend is also available directly at:

```text
http://localhost:8080
```



Stop the containers with:

```bash
docker compose down
```


## Run Locally

Open two terminals from the project root.

### 1. Start the backend

```bash
go run ./backend/cmd/server
```

The backend starts at:

```
http://localhost:8080
```

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the app at:

```
http://localhost:5173
`
