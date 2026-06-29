# Docker Setup Guide

## Fixed Issues

Your Docker configuration has been updated to properly containerize the backend and frontend:

### Backend Container (Alpine Linux + Go)

- **Port**: 8080 (configurable via `BACKEND_PORT` env var)
- **Image**: Multi-stage build with Go 1.24 for compilation
- **Runtime**: Alpine 3.21 slim base image
- **Databases**: SQLite with persistent volume
- **Uploads**: Persistent volume for user uploads
- **Health Check**: HTTP endpoint `/health` available
- **Features**:
  - Smaller image size (~50MB)
  - Security: Runs as non-root `app` user
  - Automatic migrations on startup

### Frontend Container (Node.js + Nginx)

- **Port**: 80 (configurable via `FRONTEND_PORT` env var)
- **Build**: Node.js 22 Alpine multi-stage build
- **Runtime**: Nginx Alpine for serving static files
- **SPA Support**: Configured for React SPA routes
- **Features**:
  - Optimized Vite build process
  - Proper proxy configuration to backend
  - Static file compression
  - Health check endpoint

### Docker Compose Networking

- Custom bridge network: `social-network`
- Backend and frontend communicate internally as `backend:8080`
- Nginx acts as reverse proxy for API calls
- Persistent volumes for data and uploads

## How to Use

### Prerequisites

```bash
# Fix Docker permission issue (choose one):

# Option 1: Add your user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Option 2: Use sudo (temporary)
sudo docker compose up
```

### Build Images

```bash
docker compose build
```

### Start Services

```bash
# Start both containers
docker compose up

# Or start in background
docker compose up -d

# View logs
docker compose logs -f backend      # Backend logs
docker compose logs -f frontend     # Frontend logs
```

### Stop Services

```bash
docker compose down
```

### Environment Variables

Create a `.env` file to customize ports:

```env
BACKEND_PORT=8080
FRONTEND_PORT=80
```

## Architecture

```
┌─────────────────────────────────────────────┐
│         Docker Compose Network              │
│         (social-network bridge)             │
├─────────────────────────────────────────────┤
│                                             │
│  ┌──────────────────┐   ┌──────────────┐   │
│  │   Frontend       │   │   Backend    │   │
│  │   (Nginx)        │   │   (Go App)   │   │
│  │                  │   │              │   │
│  │  Port: 80 ───┐  │   │ Port: 8080   │   │
│  │              │  │   │              │   │
│  │  Serves SPA  │  │   │ API Server   │   │
│  │  + Proxies   │  │   │ WebSockets   │   │
│  │  API to ─────┼──┼──→│ SQLite DB    │   │
│  │  backend:808←──┘  │   │              │   │
│  │  0              │   │              │   │
│  └──────────────────┘   └──────────────┘   │
│         │                     │             │
│         └──────┬──────────────┘             │
│                │                           │
│         ┌──────▼──────┐                    │
│         │  Volumes    │                    │
│         ├─────────────┤                    │
│         │ -data       │ (SQLite)           │
│         │ -uploads    │ (User files)       │
│         └─────────────┘                    │
└─────────────────────────────────────────────┘
```

## Troubleshooting

### Port Already in Use

```bash
# Check what's using the port
lsof -i :8080    # Backend port
lsof -i :80      # Frontend port

# Kill the process or use different ports
BACKEND_PORT=8081 FRONTEND_PORT=8080 docker compose up
```

### Build Failures

```bash
# Clear cache and rebuild
docker compose build --no-cache

# Check specific service
docker compose build backend
docker compose build frontend
```

### View Container Logs

```bash
docker compose logs --tail=50 backend
docker compose logs --tail=50 frontend
```

### Access Container Shell

```bash
# Backend shell
docker compose exec backend /bin/sh

# Frontend shell
docker compose exec frontend /bin/sh
```

## What Changed

1. **Backend Dockerfile**:
   - Added `curl` to Alpine for health checks
   - Multi-stage build for smaller final image
   - Proper user/permission setup
   - HEALTHCHECK configured

2. **Frontend Dockerfile**:
   - Proper multi-stage build
   - Correct COPY paths for Vite project
   - Nginx health check support
   - curl included in runtime

3. **docker-compose.yml**:
   - Added custom bridge network
   - Container names for easy reference
   - Proper volume configuration
   - Environment variables
   - Removed problematic wget dependency
   - Backend context changed to root (.)
   - Frontend context changed to ./frontend

4. **.dockerignore**: Already configured correctly

## Next Steps

1. Set up Docker permissions (see Prerequisites)
2. Run `docker compose build` to build images
3. Run `docker compose up` to start everything
4. Access frontend at `http://localhost` (or configured port)
5. Backend API available at `http://localhost:8080` (or configured port)
