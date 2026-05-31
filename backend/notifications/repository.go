package notifications

import (
	"database/sql"
	"fmt"
)

type Repository struct {
	DB *sql.DB
}

func NewRepository(database *sql.DB) *Repository {
	return &Repository{DB: database}
}

func (r *Repository) Create(params CreateParams) error {
	_, err := r.CreateWithResult(params)
	return err
}

func (r *Repository) CreateWithResult(params CreateParams) (Notification, error) {
	result, err := r.DB.Exec(`
		INSERT INTO notifications (
			recipient_id,
			actor_id,
			type,
			title,
			message,
			entity_type,
			entity_id
		)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`,
		params.RecipientID,
		params.ActorID,
		params.Type,
		params.Title,
		params.Message,
		params.EntityType,
		params.EntityID,
	)
	if err != nil {
		return Notification{}, fmt.Errorf("create notification: %w", err)
	}

	notificationID, err := result.LastInsertId()
	if err != nil {
		return Notification{}, fmt.Errorf("get notification id: %w", err)
	}

	notification, err := r.GetByID(notificationID)
	if err != nil {
		return Notification{}, err
	}
	return notification, nil
}

func (r *Repository) CreateForMany(recipientIDs []int64, actorID *int64, notificationType, title, message, entityType string, entityID int64) error {
	_, err := r.CreateForManyWithResult(recipientIDs, actorID, notificationType, title, message, entityType, entityID)
	return err
}

func (r *Repository) CreateForManyWithResult(recipientIDs []int64, actorID *int64, notificationType, title, message, entityType string, entityID int64) ([]Notification, error) {
	items := make([]Notification, 0, len(recipientIDs))
	for _, recipientID := range recipientIDs {
		if recipientID == 0 {
			continue
		}
		notification, err := r.CreateWithResult(CreateParams{
			RecipientID: recipientID,
			ActorID:     actorID,
			Type:        notificationType,
			Title:       title,
			Message:     message,
			EntityType:  entityType,
			EntityID:    entityID,
		})
		if err != nil {
			return nil, err
		}
		items = append(items, notification)
	}
	return items, nil
}

func (r *Repository) GetByID(notificationID int64) (Notification, error) {
	row := r.DB.QueryRow(`
		SELECT
			n.id,
			n.recipient_id,
			COALESCE(n.actor_id, 0),
			COALESCE(actor.nickname, ''),
			COALESCE(actor.first_name, ''),
			COALESCE(actor.last_name, ''),
			COALESCE(actor.email, ''),
			n.type,
			n.title,
			n.message,
			n.entity_type,
			n.entity_id,
			n.is_read,
			n.created_at,
			COALESCE(n.read_at, '')
		FROM notifications n
		LEFT JOIN users actor ON actor.id = n.actor_id
		WHERE n.id = ?
	`, notificationID)

	notification, err := scanNotification(row)
	if err != nil {
		return Notification{}, fmt.Errorf("get notification: %w", err)
	}
	return notification, nil
}

func (r *Repository) ListByRecipient(recipientID int64) ([]Notification, int, error) {
	rows, err := r.DB.Query(`
		SELECT
			n.id,
			n.recipient_id,
			COALESCE(n.actor_id, 0),
			COALESCE(actor.nickname, ''),
			COALESCE(actor.first_name, ''),
			COALESCE(actor.last_name, ''),
			COALESCE(actor.email, ''),
			n.type,
			n.title,
			n.message,
			n.entity_type,
			n.entity_id,
			n.is_read,
			n.created_at,
			COALESCE(n.read_at, '')
		FROM notifications n
		LEFT JOIN users actor ON actor.id = n.actor_id
		WHERE n.recipient_id = ?
		ORDER BY n.created_at DESC, n.id DESC
	`, recipientID)
	if err != nil {
		return nil, 0, fmt.Errorf("list notifications: %w", err)
	}
	defer rows.Close()

	notifications := make([]Notification, 0)
	unreadCount := 0
	for rows.Next() {
		notification, err := scanNotification(rows)
		if err != nil {
			return nil, 0, fmt.Errorf("scan notification: %w", err)
		}
		if !notification.IsRead {
			unreadCount++
		}
		notifications = append(notifications, notification)
	}
	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("iterate notifications: %w", err)
	}

	return notifications, unreadCount, nil
}

func (r *Repository) MarkRead(notificationID, recipientID int64) error {
	_, err := r.DB.Exec(`
		UPDATE notifications
		SET is_read = 1, read_at = CURRENT_TIMESTAMP
		WHERE id = ? AND recipient_id = ?
	`, notificationID, recipientID)
	if err != nil {
		return fmt.Errorf("mark notification read: %w", err)
	}
	return nil
}

func (r *Repository) MarkAllRead(recipientID int64) error {
	_, err := r.DB.Exec(`
		UPDATE notifications
		SET is_read = 1, read_at = CURRENT_TIMESTAMP
		WHERE recipient_id = ? AND is_read = 0
	`, recipientID)
	if err != nil {
		return fmt.Errorf("mark all notifications read: %w", err)
	}
	return nil
}

type scanner interface {
	Scan(dest ...any) error
}

func scanNotification(s scanner) (Notification, error) {
	var (
		notification Notification
		actorID      int64
		nickname     string
		firstName    string
		lastName     string
		email        string
		isRead       int
	)

	if err := s.Scan(
		&notification.ID,
		&notification.RecipientID,
		&actorID,
		&nickname,
		&firstName,
		&lastName,
		&email,
		&notification.Type,
		&notification.Title,
		&notification.Message,
		&notification.EntityType,
		&notification.EntityID,
		&isRead,
		&notification.CreatedAt,
		&notification.ReadAt,
	); err != nil {
		return Notification{}, err
	}

	notification.ActorID = actorID
	notification.ActorName = displayName(nickname, firstName, lastName, email)
	notification.IsRead = isRead == 1
	return notification, nil
}

func displayName(nickname, firstName, lastName, email string) string {
	if nickname != "" {
		return nickname
	}
	name := firstName + " " + lastName
	if name != " " {
		return name
	}
	return email
}
