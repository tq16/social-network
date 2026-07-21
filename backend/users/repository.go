package users

import (
	"database/sql"
	"fmt"
	"time"
)

type Repository struct {
	DB *sql.DB
}

func NewRepository(database *sql.DB) *Repository {
	return &Repository{DB: database}
}

func (r *Repository) Create(params CreateUserParams) (User, error) {
	result, err := r.DB.Exec(`
		INSERT INTO users (
			email,
			password_hash,
			first_name,
			last_name,
			date_of_birth,
			avatar_url,
			nickname,
			about_me,
			is_private
		)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`,
		params.Email,
		params.PasswordHash,
		params.FirstName,
		params.LastName,
		params.DateOfBirth,
		params.AvatarURL,
		params.Nickname,
		params.AboutMe,
		boolToInt(params.IsPrivate),
	)
	if err != nil {
		return User{}, fmt.Errorf("create user: %w", err)
	}

	userID, err := result.LastInsertId()
	if err != nil {
		return User{}, fmt.Errorf("get inserted user id: %w", err)
	}

	return r.GetByID(userID)
}

func (r *Repository) GetByID(id int64) (User, error) {
	row := r.DB.QueryRow(`
		SELECT
			id,
			email,
			first_name,
			last_name,
			date_of_birth,
			avatar_url,
			nickname,
			about_me,
			is_private,
			created_at,
			updated_at,
			last_seen
		FROM users
		WHERE id = ?
	`, id)

	user, err := scanUser(row)
	if err != nil {
		return User{}, fmt.Errorf("get user by id: %w", err)
	}

	return user, nil
}

func (r *Repository) GetByIdentifier(login string) (User, error) {
	row := r.DB.QueryRow(`
		SELECT
			id,
			email,
			first_name,
			last_name,
			date_of_birth,
			avatar_url,
			nickname,
			about_me,
			is_private,
			created_at,
			updated_at,
			last_seen
		FROM users
		WHERE email = ? OR nickname = ?
		LIMIT 1
	`, login, login)

	user, err := scanUser(row)
	if err != nil {
		return User{}, fmt.Errorf("get user by identifier: %w", err)
	}

	return user, nil
}

func (r *Repository) ListExcept(userID int64) ([]User, error) {
	rows, err := r.DB.Query(`
		SELECT
			id,
			email,
			first_name,
			last_name,
			date_of_birth,
			avatar_url,
			nickname,
			about_me,
			is_private,
			created_at,
			updated_at,
			last_seen
		FROM users
		WHERE id <> ?
		ORDER BY first_name COLLATE NOCASE, last_name COLLATE NOCASE, nickname COLLATE NOCASE
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("list users: %w", err)
	}
	defer rows.Close()

	var users []User
	for rows.Next() {
		user, err := scanUser(rows)
		if err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		users = append(users, user)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate users: %w", err)
	}

	return users, nil
}

func (r *Repository) GetByLogin(login string) (User, string, error) {
	row := r.DB.QueryRow(`
		SELECT
			id,
			email,
			first_name,
			last_name,
			date_of_birth,
			avatar_url,
			nickname,
			about_me,
			is_private,
			created_at,
			updated_at,
			last_seen,
			password_hash
		FROM users
		WHERE email = ? OR nickname = ?
		LIMIT 1
	`, login, login)

	user, passwordHash, err := scanUserWithPassword(row)
	if err != nil {
		return User{}, "", fmt.Errorf("get user by login: %w", err)
	}

	return user, passwordHash, nil
}

type scanner interface {
	Scan(dest ...any) error
}

func scanUser(s scanner) (User, error) {
	var (
		user      User
		avatarURL sql.NullString
		nickname  sql.NullString
		aboutMe   sql.NullString
		isPrivate int
		lastSeen  sql.NullString
	)

	if err := s.Scan(
		&user.ID,
		&user.Email,
		&user.FirstName,
		&user.LastName,
		&user.DateOfBirth,
		&avatarURL,
		&nickname,
		&aboutMe,
		&isPrivate,
		&user.CreatedAt,
		&user.UpdatedAt,
		&lastSeen,
	); err != nil {
		return User{}, err
	}

	user.AvatarURL = avatarURL.String
	user.Nickname = nickname.String
	user.AboutMe = aboutMe.String
	user.IsPrivate = isPrivate == 1
	user.LastSeen = lastSeen.String

	return user, nil
}

func scanUserWithPassword(s scanner) (User, string, error) {
	var (
		user         User
		avatarURL    sql.NullString
		nickname     sql.NullString
		aboutMe      sql.NullString
		isPrivate    int
		lastSeen     sql.NullString
		passwordHash string
	)

	if err := s.Scan(
		&user.ID,
		&user.Email,
		&user.FirstName,
		&user.LastName,
		&user.DateOfBirth,
		&avatarURL,
		&nickname,
		&aboutMe,
		&isPrivate,
		&user.CreatedAt,
		&user.UpdatedAt,
		&lastSeen,
		&passwordHash,
	); err != nil {
		return User{}, "", err
	}

	user.AvatarURL = avatarURL.String
	user.Nickname = nickname.String
	user.AboutMe = aboutMe.String
	user.IsPrivate = isPrivate == 1
	user.LastSeen = lastSeen.String

	return user, passwordHash, nil
}

func boolToInt(value bool) int {
	if value {
		return 1
	}
	return 0
}

func (r *Repository) UpdateLastSeen(userID int64, at time.Time) error {
	_, err := r.DB.Exec(`
		UPDATE users
		SET last_seen = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`, at.UTC().Format("2006-01-02 15:04:05"), userID)
	if err != nil {
		return fmt.Errorf("update last seen: %w", err)
	}
	return nil
}
