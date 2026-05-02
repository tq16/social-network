package chat

import (
	"database/sql"
	"fmt"
)

type Repository struct {
	db *sql.DB
}

func NewRepository(db *sql.DB) *Repository {
	return &Repository{db: db}
}

func (r *Repository) Create(senderID, receiverID int64, content string) (*PrivateMessage, error) {
	result, err := r.db.Exec(`
		INSERT INTO private_messages (sender_id, receiver_id, content)
		VALUES (?, ?, ?)
	`, senderID, receiverID, content)
	if err != nil {
		return nil, fmt.Errorf("create private message: %w", err)
	}

	messageID, err := result.LastInsertId()
	if err != nil {
		return nil, fmt.Errorf("get private message id: %w", err)
	}

	return r.GetByID(messageID)
}

func (r *Repository) GetByID(id int64) (*PrivateMessage, error) {
	message := &PrivateMessage{}
	err := r.db.QueryRow(`
		SELECT id, sender_id, receiver_id, content, created_at, COALESCE(read_at, '')
		FROM private_messages
		WHERE id = ?
	`, id).Scan(
		&message.ID,
		&message.SenderID,
		&message.ReceiverID,
		&message.Content,
		&message.CreatedAt,
		&message.ReadAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get private message: %w", err)
	}

	return message, nil
}

func (r *Repository) ListBetweenUsers(userID, otherUserID int64) ([]*PrivateMessage, error) {
	rows, err := r.db.Query(`
		SELECT id, sender_id, receiver_id, content, created_at, COALESCE(read_at, '')
		FROM private_messages
		WHERE
			(sender_id = ? AND receiver_id = ?)
			OR (sender_id = ? AND receiver_id = ?)
		ORDER BY created_at ASC, id ASC
	`, userID, otherUserID, otherUserID, userID)
	if err != nil {
		return nil, fmt.Errorf("list private messages: %w", err)
	}
	defer rows.Close()

	var messages []*PrivateMessage
	for rows.Next() {
		message := &PrivateMessage{}
		if err := rows.Scan(
			&message.ID,
			&message.SenderID,
			&message.ReceiverID,
			&message.Content,
			&message.CreatedAt,
			&message.ReadAt,
		); err != nil {
			return nil, fmt.Errorf("scan private message: %w", err)
		}
		messages = append(messages, message)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate private messages: %w", err)
	}
	if messages == nil {
		messages = []*PrivateMessage{}
	}

	return messages, nil
}
