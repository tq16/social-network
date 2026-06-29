FROM golang:1.24-alpine AS build

WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY backend ./backend
RUN CGO_ENABLED=0 GOOS=linux go build -o /out/social-network ./backend/cmd/server

FROM alpine:3.21

RUN apk add --no-cache sqlite curl \
    && addgroup -S app && adduser -S app -G app \
    && mkdir -p /app/uploads /data \
    && chown -R app:app /app /data

WORKDIR /app

COPY --from=build /out/social-network ./social-network

USER app

ENV PORT=8080
ENV DB_PATH=/data/social-network.db
ENV UPLOAD_DIR=/app/uploads

EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
    CMD curl -f http://localhost:8080/health || exit 1

CMD ["./social-network"]
