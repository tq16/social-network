package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"social-network/backend/auth"
	"social-network/backend/chat"
	"social-network/backend/db"
	"social-network/backend/follow"
	"social-network/backend/posts"
	"social-network/backend/profiles"
	"social-network/backend/sessions"
	"social-network/backend/users"
	ws "social-network/backend/websocket"
)

func main() {
	databasePath := getenv("DB_PATH", "social-network.db")
	port := getenv("PORT", "8080")

	database, err := db.Open(databasePath)
	if err != nil {
		log.Fatal(err)
	}
	defer database.Close()

	if err := db.Migrate(database); err != nil {
		log.Fatal(err)
	}

	userRepo := users.NewRepository(database)
	sessionRepo := sessions.NewRepository(database)
	followRepo := follow.NewRepository(database)
	hub := ws.NewHub()
	go hub.Run()
	authHandler := auth.NewHandler(userRepo, sessionRepo, 7*24*time.Hour, hub)
	followHandler := follow.NewHandler(followRepo, userRepo)
	authMiddleware := auth.NewMiddleware(sessionRepo)
	postRepo := posts.NewRepository(database)
	postHandler := &posts.Handler{Posts: postRepo}
	profileRepo := profiles.NewRepository(database)
	profileHandler := &profiles.Handler{Profiles: profileRepo}
	chatRepo := chat.NewRepository(database)
	chatHandler := chat.NewHandler(chatRepo, followRepo, userRepo, hub)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})

	// Auth
	mux.HandleFunc("POST /auth/register", authHandler.Register)
	mux.HandleFunc("POST /auth/login", authHandler.Login)
	mux.HandleFunc("POST /auth/logout", authHandler.Logout)
	mux.Handle("GET /auth/me", authMiddleware.RequireAuth(http.HandlerFunc(authHandler.Me)))
	mux.Handle("POST /follow/{id}", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.FollowUser)))
	mux.Handle("DELETE /follow/{id}", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.UnfollowUser)))
	mux.Handle(
		"GET /follow-requests",
		authMiddleware.RequireAuth(http.HandlerFunc(followHandler.ListPendingRequests)),
	)
	mux.Handle(
		"POST /follow-requests/{id}/accept",
		authMiddleware.RequireAuth(http.HandlerFunc(followHandler.AcceptRequest)),
	)
	mux.Handle(
		"POST /follow-requests/{id}/reject",
		authMiddleware.RequireAuth(http.HandlerFunc(followHandler.RejectRequest)),
	)
	mux.Handle("GET /users/lookup", http.HandlerFunc(followHandler.ResolveUser))
	mux.Handle("GET /users/{id}/followers", http.HandlerFunc(followHandler.ListFollowers))
	mux.Handle("GET /users/{id}/following", http.HandlerFunc(followHandler.ListFollowing))

	// Profile
	mux.Handle("GET /profile/me", authMiddleware.RequireAuth(http.HandlerFunc(profileHandler.GetMyProfile)))
	mux.Handle("PATCH /profile/me", authMiddleware.RequireAuth(http.HandlerFunc(profileHandler.UpdateMyProfile)))
	mux.Handle("PATCH /profile/me/privacy", authMiddleware.RequireAuth(http.HandlerFunc(profileHandler.UpdateMyPrivacy)))
	mux.Handle("GET /profiles/{id}", authMiddleware.RequireAuth(http.HandlerFunc(profileHandler.GetUserProfile)))

	// WebSocket
	mux.Handle("GET /ws", authMiddleware.RequireAuth(http.HandlerFunc(authHandler.WSHandler)))

	// Chat
	mux.Handle("GET /messages/private/{id}", authMiddleware.RequireAuth(http.HandlerFunc(chatHandler.GetPrivateMessages)))
	mux.Handle("POST /messages/private/{id}", authMiddleware.RequireAuth(http.HandlerFunc(chatHandler.SendPrivateMessage)))

	// Posts
	mux.Handle("POST /posts", authMiddleware.RequireAuth(http.HandlerFunc(postHandler.CreatePost)))
	mux.Handle("DELETE /posts/{id}", authMiddleware.RequireAuth(http.HandlerFunc(postHandler.DeletePost)))
	mux.Handle("GET /feed", authMiddleware.RequireAuth(http.HandlerFunc(postHandler.GetFeed)))
	mux.Handle("GET /users/{id}/posts", authMiddleware.RequireAuth(http.HandlerFunc(postHandler.GetUserPosts)))

	server := &http.Server{
		Addr:         ":" + port,
		Handler:      mux,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  30 * time.Second,
	}

	log.Printf("server running on http://localhost:%s", port)
	log.Fatal(server.ListenAndServe())
}

func getenv(key, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}
