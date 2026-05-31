# Circle Social Network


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

