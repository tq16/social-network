#!/bin/bash
# Quick start script for Docker Compose

set -e

echo "🚀 Starting Social Network Application with Docker..."

# Check if docker is available
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check Docker daemon
if ! docker ps &> /dev/null; then
    echo "❌ Cannot connect to Docker daemon."
    echo "   Try: sudo usermod -aG docker $USER && newgrp docker"
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "   Edit .env to customize ports if needed"
fi

# Build images
echo ""
echo "🔨 Building Docker images..."
docker compose build

# Start containers
echo ""
echo "🐳 Starting containers..."
docker compose up -d

# Wait for services to be ready
echo ""
echo "⏳ Waiting for services to be ready..."
sleep 3

# Check service status
echo ""
echo "✅ Services started successfully!"
echo ""
echo "📍 Access points:"
echo "   Frontend: http://localhost:$(grep FRONTEND_PORT .env | cut -d= -f2 || echo 80)"
echo "   Backend:  http://localhost:$(grep BACKEND_PORT .env | cut -d= -f2 || echo 8080)"
echo ""
echo "📊 View logs:"
echo "   docker compose logs -f"
echo ""
echo "🛑 Stop services:"
echo "   docker compose down"
