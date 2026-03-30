package sessions

import (
	"net/http"
	"os"
	"strconv"
	"time"
)

const CookieName = "session_id"

func SetCookie(w http.ResponseWriter, sessionID string, ttl time.Duration) {
	http.SetCookie(w, &http.Cookie{
		Name:     CookieName,
		Value:    sessionID,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Secure:   cookieSecure(),
		Expires:  time.Now().Add(ttl),
		MaxAge:   int(ttl.Seconds()),
	})
}

func ClearCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     CookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Secure:   cookieSecure(),
		MaxAge:   -1,
		Expires:  time.Unix(0, 0),
	})
}

func cookieSecure() bool {
	value := os.Getenv("COOKIE_SECURE")
	if value == "" {
		return false
	}

	secure, err := strconv.ParseBool(value)
	if err != nil {
		return false
	}

	return secure
}
