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
	return r.ListBetweenUsersPage(userID, otherUserID, 0, 0)
}

func (r *Repository) ListBetweenUsersPage(userID, otherUserID int64, limit, offset int) ([]*PrivateMessage, error) {
	if limit <= 0 {
		return r.listAllBetweenUsers(userID, otherUserID)
	}
	if offset < 0 {
		offset = 0
	}

	rows, err := r.db.Query(`
		SELECT id, sender_id, receiver_id, content, created_at, COALESCE(read_at, '')
		FROM (
			SELECT id, sender_id, receiver_id, content, created_at, read_at
			FROM private_messages
			WHERE
				(sender_id = ? AND receiver_id = ?)
				OR (sender_id = ? AND receiver_id = ?)
			ORDER BY created_at DESC, id DESC
			LIMIT ? OFFSET ?
		)
		ORDER BY created_at ASC, id ASC
	`, userID, otherUserID, otherUserID, userID, limit, offset)
	if err != nil {
		return nil, fmt.Errorf("list private messages: %w", err)
	}
	defer rows.Close()

	return scanPrivateMessages(rows)
}

func (r *Repository) listAllBetweenUsers(userID, otherUserID int64) ([]*PrivateMessage, error) {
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

	return scanPrivateMessages(rows)
}

func scanPrivateMessages(rows *sql.Rows) ([]*PrivateMessage, error) {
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

func (r *Repository) ListPrivateConversations(userID int64) ([]PrivateConversation, error) {
	rows, err := r.db.Query(`
		WITH conversation_messages AS (
			SELECT
				pm.id,
				pm.sender_id,
				pm.receiver_id,
				pm.content,
				pm.created_at,
				CASE
					WHEN pm.sender_id = ? THEN pm.receiver_id
					ELSE pm.sender_id
				END AS other_user_id
			FROM private_messages pm
			WHERE pm.sender_id = ? OR pm.receiver_id = ?
		),
		latest_messages AS (
			SELECT other_user_id, MAX(id) AS latest_id
			FROM conversation_messages
			GROUP BY other_user_id
		)
		SELECT
			u.id,
			u.email,
			u.first_name,
			u.last_name,
			COALESCE(u.nickname, ''),
			COALESCE(u.avatar_url, ''),
			u.is_private,
			cm.content,
			cm.created_at
		FROM latest_messages lm
		JOIN conversation_messages cm ON cm.id = lm.latest_id
		JOIN users u ON u.id = lm.other_user_id
		WHERE u.id <> ?
		ORDER BY cm.created_at DESC, cm.id DESC
	`, userID, userID, userID, userID)
	if err != nil {
		return nil, fmt.Errorf("list private conversations: %w", err)
	}
	defer rows.Close()

	var conversations []PrivateConversation
	for rows.Next() {
		var conversation PrivateConversation
		var isPrivate int
		if err := rows.Scan(
			&conversation.ID,
			&conversation.Email,
			&conversation.FirstName,
			&conversation.LastName,
			&conversation.Nickname,
			&conversation.AvatarURL,
			&isPrivate,
			&conversation.LatestMessage,
			&conversation.LatestMessageAt,
		); err != nil {
			return nil, fmt.Errorf("scan private conversation: %w", err)
		}
		conversation.IsPrivate = isPrivate == 1
		conversations = append(conversations, conversation)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate private conversations: %w", err)
	}
	if conversations == nil {
		conversations = []PrivateConversation{}
	}

	return conversations, nil
}

func (r *Repository) CreateGroupMessage(groupID, senderID int64, content string) (*GroupMessage, error) {
	result, err := r.db.Exec(`
		INSERT INTO group_messages (group_id, sender_id, content)
		VALUES (?, ?, ?)
	`, groupID, senderID, content)
	if err != nil {
		return nil, fmt.Errorf("create group message: %w", err)
	}

	messageID, err := result.LastInsertId()
	if err != nil {
		return nil, fmt.Errorf("get group message id: %w", err)
	}

	return r.GetGroupMessageByID(messageID)
}

func (r *Repository) GetGroupMessageByID(id int64) (*GroupMessage, error) {
	message := &GroupMessage{}
	var nickname, firstName, lastName, email string

	err := r.db.QueryRow(`
		SELECT
			gm.id,
			gm.group_id,
			gm.sender_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			gm.content,
			gm.created_at
		FROM group_messages gm
		JOIN users u ON u.id = gm.sender_id
		WHERE gm.id = ?
	`, id).Scan(
		&message.ID,
		&message.GroupID,
		&message.SenderID,
		&nickname,
		&firstName,
		&lastName,
		&email,
		&message.Content,
		&message.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get group message: %w", err)
	}

	message.SenderName = displayChatName(nickname, firstName, lastName, email)
	return message, nil
}

func (r *Repository) ListGroupMessages(groupID int64) ([]*GroupMessage, error) {
	rows, err := r.db.Query(`
		SELECT
			gm.id,
			gm.group_id,
			gm.sender_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			gm.content,
			gm.created_at
		FROM group_messages gm
		JOIN users u ON u.id = gm.sender_id
		WHERE gm.group_id = ?
		ORDER BY gm.created_at ASC, gm.id ASC
	`, groupID)
	if err != nil {
		return nil, fmt.Errorf("list group messages: %w", err)
	}
	defer rows.Close()

	var messages []*GroupMessage
	for rows.Next() {
		message := &GroupMessage{}
		var nickname, firstName, lastName, email string
		if err := rows.Scan(
			&message.ID,
			&message.GroupID,
			&message.SenderID,
			&nickname,
			&firstName,
			&lastName,
			&email,
			&message.Content,
			&message.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan group message: %w", err)
		}
		message.SenderName = displayChatName(nickname, firstName, lastName, email)
		messages = append(messages, message)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate group messages: %w", err)
	}
	if messages == nil {
		messages = []*GroupMessage{}
	}

	return messages, nil
}

func displayChatName(nickname, firstName, lastName, email string) string {
	if nickname != "" {
		return nickname
	}
	name := firstName + " " + lastName
	if name != " " {
		return name
	}
	return email
}
