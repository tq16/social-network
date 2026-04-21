package auth

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"social-network/backend/sessions"
	"social-network/backend/users"
	ws "social-network/backend/websocket"

	"golang.org/x/crypto/bcrypt"
)

// Handler holds all dependencies for auth HTTP handlers.
// Hub is the only new field — everything else is unchanged.
type Handler struct {
	Users      *users.Repository
	Sessions   *sessions.Repository
	SessionTTL time.Duration
	Hub        *ws.Hub // WebSocket hub — used by WSHandler in ws_handler.go
}

// NewHandler now accepts hub as the last argument.
// Update the call in main.go: auth.NewHandler(userRepo, sessionRepo, ttl, hub)
func NewHandler(
	userRepo *users.Repository,
	sessionRepo *sessions.Repository,
	sessionTTL time.Duration,
	hub *ws.Hub,
) *Handler {
	return &Handler{
		Users:      userRepo,
		Sessions:   sessionRepo,
		SessionTTL: sessionTTL,
		Hub:        hub,
	}
}

// ── Everything below this line is IDENTICAL to your original handlers.go ──

type registerRequest struct {
	Email       string `json:"email"`
	Password    string `json:"password"`
	FirstName   string `json:"first_name"`
	LastName    string `json:"last_name"`
	DateOfBirth string `json:"date_of_birth"`
	AvatarURL   string `json:"avatar_url"`
	Nickname    string `json:"nickname"`
	AboutMe     string `json:"about_me"`
	IsPrivate   bool   `json:"is_private"`
}

type loginRequest struct {
	Login    string `json:"login"`
	Password string `json:"password"`
}

func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	firstName := strings.TrimSpace(req.FirstName)
	lastName := strings.TrimSpace(req.LastName)
	password := req.Password
	dateOfBirth := strings.TrimSpace(req.DateOfBirth)

	if _, err := mail.ParseAddress(email); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid email")
		return
	}

	if len(password) < 8 {
		writeJSONError(w, http.StatusBadRequest, "password must be at least 8 characters")
		return
	}

	if firstName == "" || lastName == "" {
		writeJSONError(w, http.StatusBadRequest, "first_name and last_name are required")
		return
	}

	if _, err := time.Parse("2006-01-02", dateOfBirth); err != nil {
		writeJSONError(w, http.StatusBadRequest, "date_of_birth must use YYYY-MM-DD")
		return
	}

	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to hash password")
		return
	}

	params := users.CreateUserParams{
		Email:        email,
		PasswordHash: string(passwordHash),
		FirstName:    firstName,
		LastName:     lastName,
		DateOfBirth:  dateOfBirth,
		AvatarURL:    optionalString(req.AvatarURL),
		Nickname:     optionalString(req.Nickname),
		AboutMe:      optionalString(req.AboutMe),
		IsPrivate:    req.IsPrivate,
	}

	user, err := h.Users.Create(params)
	if err != nil {
		if isUniqueConstraintError(err) {
			writeJSONError(w, http.StatusConflict, "email or nickname already exists")
			return
		}
		writeJSONError(w, http.StatusInternalServerError, "failed to create user")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"message": "user registered successfully",
		"user":    user,
	})
}

func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	login := strings.TrimSpace(req.Login)
	if login == "" || req.Password == "" {
		writeJSONError(w, http.StatusBadRequest, "login and password are required")
		return
	}

	user, passwordHash, err := h.Users.GetByLogin(login)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeJSONError(w, http.StatusUnauthorized, "invalid credentials")
			return
		}
		writeJSONError(w, http.StatusInternalServerError, "failed to get user")
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(req.Password)); err != nil {
		writeJSONError(w, http.StatusUnauthorized, "invalid credentials")
		return
	}

	session, err := h.Sessions.Create(user.ID, h.SessionTTL)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to create session")
		return
	}

	sessions.SetCookie(w, session.ID, h.SessionTTL)

	writeJSON(w, http.StatusOK, map[string]any{
		"message": "login successful",
		"user":    user,
	})
}

func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie(sessions.CookieName)
	if err == nil {
		_ = h.Sessions.Delete(cookie.Value)
	}
	sessions.ClearCookie(w)
	writeJSON(w, http.StatusOK, map[string]any{
		"message": "logout successful",
	})
}

func (h *Handler) Me(w http.ResponseWriter, r *http.Request) {
	userID, ok := UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	user, err := h.Users.GetByID(userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load current user")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"user": user,
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func optionalString(value string) *string {
	trimmed := strings.TrimSpace(value)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}

func isUniqueConstraintError(err error) bool {
	message := strings.ToLower(err.Error())
	return strings.Contains(message, "unique") || strings.Contains(message, "constraint")
}
