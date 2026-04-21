package auth

import (
	"context"
	"database/sql"
	"errors"
	"net/http"

	"social-network/backend/sessions"
)

type contextKey string

const userIDKey contextKey = "user_id"

type Middleware struct {
	Sessions *sessions.Repository
}

func NewMiddleware(sessionRepo *sessions.Repository) *Middleware {
	return &Middleware{Sessions: sessionRepo}
}

func (m *Middleware) RequireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cookie, err := r.Cookie(sessions.CookieName)
		if err != nil {
			writeJSONError(w, http.StatusUnauthorized, "authentication required")
			return
		}

		session, err := m.Sessions.GetValid(cookie.Value)
		if err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				sessions.ClearCookie(w)
				writeJSONError(w, http.StatusUnauthorized, "session expired or invalid")
				return
			}

			writeJSONError(w, http.StatusInternalServerError, "failed to validate session")
			return
		}

		ctx := context.WithValue(r.Context(), userIDKey, session.UserID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func UserIDFromContext(ctx context.Context) (int64, bool) {
	userID, ok := ctx.Value(userIDKey).(int64)
	return userID, ok
}
