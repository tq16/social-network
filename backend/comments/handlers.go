package comments

import (
	"encoding/json"
	"net/http"
	"strings"

	"social-network/backend/auth"
	"social-network/backend/uploads"
)

type Handler struct {
	Comments *Repository
	Uploads  *uploads.Service
}

func (h *Handler) ListComments(w http.ResponseWriter, r *http.Request) {
	viewerID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	postID, err := extractIDFromPath(r.URL.Path, "/posts/", "/comments")
	if err != nil {
		http.Error(w, "invalid post id", http.StatusBadRequest)
		return
	}

	canView, err := h.Comments.CanViewPost(postID, viewerID)
	if err != nil {
		http.Error(w, "failed to load comments", http.StatusInternalServerError)
		return
	}
	if !canView {
		http.Error(w, "you cannot view comments for this post", http.StatusForbidden)
		return
	}

	comments, err := h.Comments.ListByPostID(postID, viewerID)
	if err != nil {
		http.Error(w, "failed to load comments", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{"comments": comments})
}

func (h *Handler) CreateComment(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	postID, err := extractIDFromPath(r.URL.Path, "/posts/", "/comments")
	if err != nil {
		http.Error(w, "invalid post id", http.StatusBadRequest)
		return
	}

	canView, err := h.Comments.CanViewPost(postID, userID)
	if err != nil {
		http.Error(w, "failed to create comment", http.StatusInternalServerError)
		return
	}
	if !canView {
		http.Error(w, "you cannot comment on this post", http.StatusForbidden)
		return
	}

	content, imageURL, err := parseCommentRequest(r, h.Uploads)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	if content == "" && imageURL == nil {
		http.Error(w, "comment content or image is required", http.StatusBadRequest)
		return
	}

	comment, err := h.Comments.Create(CreateCommentParams{
		PostID:   postID,
		UserID:   userID,
		Content:  content,
		ImageURL: imageURL,
	})
	if err != nil {
		http.Error(w, "failed to create comment", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]any{"comment": comment})
}

func parseCommentRequest(r *http.Request, uploadService *uploads.Service) (string, *string, error) {
	contentType := r.Header.Get("Content-Type")
	if strings.Contains(contentType, "multipart/form-data") {
		return parseMultipartComment(r, uploadService)
	}

	var body struct {
		Content string `json:"content"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		return "", nil, err
	}

	content := strings.TrimSpace(body.Content)
	return content, nil, nil
}

func parseMultipartComment(r *http.Request, uploadService *uploads.Service) (string, *string, error) {
	if err := r.ParseMultipartForm(uploads.MaxImageSize + (1 << 20)); err != nil {
		return "", nil, err
	}

	content := strings.TrimSpace(r.FormValue("content"))
	imageURL, err := saveUploadedImage(r, uploadService, "image", "comments")
	if err != nil {
		return "", nil, err
	}

	return content, imageURL, nil
}
