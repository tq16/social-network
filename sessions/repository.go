package sessions

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"fmt"
	"time"
)

const sqliteTimeLayout = "2006-01-02 15:04:05"

type Repository struct {
	DB *sql.DB
}

func NewRepository(database *sql.DB) *Repository {
	return &Repository{DB: database}
}

func (r *Repository) Create(userID int64, ttl time.Duration) (Session, error) {
	sessionID, err := newSessionID()
	if err != nil {
		return Session{}, err
	}

	now := time.Now().UTC()
	session := Session{
		ID:        sessionID,
		UserID:    userID,
		CreatedAt: now.Format(sqliteTimeLayout),
		ExpiresAt: now.Add(ttl).Format(sqliteTimeLayout),
	}

	_, err = r.DB.Exec(`
		INSERT INTO sessions (id, user_id, created_at, expires_at)
		VALUES (?, ?, ?, ?)
	`, session.ID, session.UserID, session.CreatedAt, session.ExpiresAt)
	if err != nil {
		return Session{}, fmt.Errorf("create session: %w", err)
	}

	return session, nil
}

func (r *Repository) GetValid(sessionID string) (Session, error) {
	row := r.DB.QueryRow(`
		SELECT id, user_id, created_at, expires_at
		FROM sessions
		WHERE id = ? AND expires_at > CURRENT_TIMESTAMP
	`, sessionID)

	var session Session
	if err := row.Scan(&session.ID, &session.UserID, &session.CreatedAt, &session.ExpiresAt); err != nil {
		return Session{}, err
	}

	return session, nil
}

func (r *Repository) Delete(sessionID string) error {
	if _, err := r.DB.Exec(`DELETE FROM sessions WHERE id = ?`, sessionID); err != nil {
		return fmt.Errorf("delete session: %w", err)
	}

	return nil
}

func (r *Repository) DeleteExpired() error {
	if _, err := r.DB.Exec(`DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP`); err != nil {
		return fmt.Errorf("delete expired sessions: %w", err)
	}

	return nil
}

func newSessionID() (string, error) {
	bytes := make([]byte, 32)
	if _, err := rand.Read(bytes); err != nil {
		return "", fmt.Errorf("generate session id: %w", err)
	}

	return hex.EncodeToString(bytes), nil
}
