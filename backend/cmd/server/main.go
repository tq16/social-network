package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"social-network/backend/auth"
	"social-network/backend/chat"
	"social-network/backend/comments"
	"social-network/backend/db"
	"social-network/backend/follow"
	"social-network/backend/groupposts"
	"social-network/backend/groups"
	"social-network/backend/notifications"
	"social-network/backend/posts"
	"social-network/backend/profiles"
	"social-network/backend/sessions"
	"social-network/backend/uploads"
	"social-network/backend/users"
	ws "social-network/backend/websocket"
)

func main() {
	databasePath := getenv("DB_PATH", "social-network.db")
	port := getenv("PORT", "8080")
	uploadDir := getenv("UPLOAD_DIR", defaultUploadDir())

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
	groupRepo := groups.NewRepository(database)
	notificationRepo := notifications.NewRepository(database)
	hub := ws.NewHub()
	hub.GroupMembers = groupRepo.ListMemberIDs
	go hub.Run()
	uploadService := uploads.NewService(uploadDir)
	authHandler := auth.NewHandler(userRepo, sessionRepo, 7*24*time.Hour, hub, uploadService)
	followHandler := follow.NewHandler(followRepo, userRepo, notificationRepo, hub)
	groupHandler := groups.NewHandler(groupRepo, userRepo, notificationRepo, hub)
	notificationHandler := notifications.NewHandler(notificationRepo)
	authMiddleware := auth.NewMiddleware(sessionRepo)
	groupPostRepo := groupposts.NewRepository(database)
	groupPostHandler := groupposts.NewHandler(groupPostRepo, groupRepo, uploadService)
	postRepo := posts.NewRepository(database)
	postHandler := &posts.Handler{Posts: postRepo, Uploads: uploadService}
	commentRepo := comments.NewRepository(database)
	commentHandler := &comments.Handler{Comments: commentRepo, Uploads: uploadService}
	profileRepo := profiles.NewRepository(database)
	profileHandler := &profiles.Handler{Profiles: profileRepo, Uploads: uploadService}
	chatRepo := chat.NewRepository(database)
	chatHandler := chat.NewHandler(chatRepo, followRepo, userRepo, groupRepo, hub)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})
	mux.Handle("GET /uploads/", http.StripPrefix("/uploads/", http.FileServer(http.Dir(uploadDir))))

	mux.HandleFunc("POST /auth/register", authHandler.Register)
	mux.HandleFunc("POST /auth/login", authHandler.Login)
	mux.HandleFunc("POST /auth/logout", authHandler.Logout)
	mux.Handle("GET /auth/me", authMiddleware.RequireAuth(http.HandlerFunc(authHandler.Me)))
	mux.Handle("POST /follow/{id}", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.FollowUser)))
	mux.Handle("DELETE /follow/{id}", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.UnfollowUser)))
	mux.Handle("GET /follow-requests", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.ListPendingRequests)))
	mux.Handle("POST /follow-requests/{id}/accept", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.AcceptRequest)))
	mux.Handle("POST /follow-requests/{id}/reject", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.RejectRequest)))
	mux.Handle("GET /users/lookup", http.HandlerFunc(followHandler.ResolveUser))
	mux.Handle("GET /users/{id}/followers", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.ListFollowers)))
	mux.Handle("GET /users/{id}/following", authMiddleware.RequireAuth(http.HandlerFunc(followHandler.ListFollowing)))

	mux.Handle("GET /groups", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.ListGroups)))
	mux.Handle("GET /groups/mine", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.ListMyGroups)))
	mux.Handle("POST /groups", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.CreateGroup)))
	mux.Handle("GET /groups/{id}", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.GetGroup)))
	mux.Handle("GET /groups/{id}/members", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.ListMembers)))
	mux.Handle("POST /groups/{id}/invite", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.InviteUser)))
	mux.Handle("GET /group-invitations", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.ListInvitations)))
	mux.Handle("POST /group-invitations/{id}/accept", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.AcceptInvitation)))
	mux.Handle("POST /group-invitations/{id}/reject", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.RejectInvitation)))
	mux.Handle("POST /groups/{id}/join-requests", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.CreateJoinRequest)))
	mux.Handle("GET /group-join-requests", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.ListJoinRequests)))
	mux.Handle("POST /group-join-requests/{id}/accept", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.AcceptJoinRequest)))
	mux.Handle("POST /group-join-requests/{id}/reject", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.RejectJoinRequest)))
	mux.Handle("GET /groups/{id}/events", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.ListEvents)))
	mux.Handle("POST /groups/{id}/events", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.CreateEvent)))
	mux.Handle("POST /group-events/{id}/respond", authMiddleware.RequireAuth(http.HandlerFunc(groupHandler.RespondToEvent)))
	mux.Handle("GET /groups/{id}/posts", authMiddleware.RequireAuth(http.HandlerFunc(groupPostHandler.ListGroupPosts)))
	mux.Handle("POST /groups/{id}/posts", authMiddleware.RequireAuth(http.HandlerFunc(groupPostHandler.CreateGroupPost)))
	mux.Handle("DELETE /group-posts/{id}", authMiddleware.RequireAuth(http.HandlerFunc(groupPostHandler.DeleteGroupPost)))
	mux.Handle("GET /group-posts/{id}/comments", authMiddleware.RequireAuth(http.HandlerFunc(groupPostHandler.ListComments)))
	mux.Handle("POST /group-posts/{id}/comments", authMiddleware.RequireAuth(http.HandlerFunc(groupPostHandler.CreateComment)))

	mux.Handle("GET /notifications", authMiddleware.RequireAuth(http.HandlerFunc(notificationHandler.List)))
	mux.Handle("POST /notifications/read-all", authMiddleware.RequireAuth(http.HandlerFunc(notificationHandler.MarkAllRead)))
	mux.Handle("POST /notifications/{id}/read", authMiddleware.RequireAuth(http.HandlerFunc(notificationHandler.MarkRead)))

	mux.Handle("GET /profile/me", authMiddleware.RequireAuth(http.HandlerFunc(profileHandler.GetMyProfile)))
	mux.Handle("PATCH /profile/me", authMiddleware.RequireAuth(http.HandlerFunc(profileHandler.UpdateMyProfile)))
	mux.Handle("PATCH /profile/me/privacy", authMiddleware.RequireAuth(http.HandlerFunc(profileHandler.UpdateMyPrivacy)))
	mux.Handle("GET /profiles/{id}", authMiddleware.RequireAuth(http.HandlerFunc(profileHandler.GetUserProfile)))

	mux.Handle("GET /ws", authMiddleware.RequireAuth(http.HandlerFunc(authHandler.WSHandler)))

	mux.Handle("GET /messages/private/{id}", authMiddleware.RequireAuth(http.HandlerFunc(chatHandler.GetPrivateMessages)))
	mux.Handle("POST /messages/private/{id}", authMiddleware.RequireAuth(http.HandlerFunc(chatHandler.SendPrivateMessage)))
	mux.Handle("GET /groups/{id}/messages", authMiddleware.RequireAuth(http.HandlerFunc(chatHandler.GetGroupMessages)))
	mux.Handle("POST /groups/{id}/messages", authMiddleware.RequireAuth(http.HandlerFunc(chatHandler.SendGroupMessage)))

	mux.Handle("POST /posts", authMiddleware.RequireAuth(http.HandlerFunc(postHandler.CreatePost)))
	mux.Handle("DELETE /posts/{id}", authMiddleware.RequireAuth(http.HandlerFunc(postHandler.DeletePost)))
	mux.Handle("GET /feed", authMiddleware.RequireAuth(http.HandlerFunc(postHandler.GetFeed)))
	mux.Handle("GET /users/{id}/posts", authMiddleware.RequireAuth(http.HandlerFunc(postHandler.GetUserPosts)))
	mux.Handle("GET /posts/{id}/comments", authMiddleware.RequireAuth(http.HandlerFunc(commentHandler.ListComments)))
	mux.Handle("POST /posts/{id}/comments", authMiddleware.RequireAuth(http.HandlerFunc(commentHandler.CreateComment)))

	server := &http.Server{
		Addr:         ":" + port,
		Handler:      mux,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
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
