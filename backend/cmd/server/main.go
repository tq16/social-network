package main

import (
	"log"
	"os"
	"path/filepath"
	"time"

	"social-network/backend/app"
	"social-network/backend/server"
)

func main() {
	port := getenv("PORT", "8080")
	application, err := app.New(app.Config{
		DatabasePath: getenv("DB_PATH", "social-network.db"),
		UploadDir:    getenv("UPLOAD_DIR", defaultUploadDir()),
		SessionTTL:   7 * 24 * time.Hour,
	})
	if err != nil {
		log.Fatal(err)
	}
	defer application.Close()

	httpServer := server.New(port, application.Handler())
	log.Printf("server running on http://localhost:%s", port)
	log.Fatal(httpServer.ListenAndServe())
}

func getenv(key, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}

func defaultUploadDir() string {
	cwd, err := os.Getwd()
	if err != nil {
		return "uploads"
	}

	current := cwd
	for {
		if _, err := os.Stat(filepath.Join(current, "go.mod")); err == nil {
			return filepath.Join(current, "uploads")
		}
		next := filepath.Dir(current)
		if next == current {
			return filepath.Join(cwd, "uploads")
		}
		current = next
	}
}
