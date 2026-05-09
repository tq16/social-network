package posts

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"social-network/backend/auth"
	"social-network/backend/uploads"
)

type Handler struct {
	Posts   *Repository
	Uploads *uploads.Service
}

func (h *Handler) CreatePost(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	req, err := parseCreatePostRequest(r, h.Uploads)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	req.Content = strings.TrimSpace(req.Content)
	if req.Content == "" && req.ImageURL == nil {
		http.Error(w, "post content or image is required", http.StatusBadRequest)
		return
	}

	if req.Privacy == "" {
		req.Privacy = "public"
	}
	if req.Privacy != "public" && req.Privacy != "followers" && req.Privacy != "private" {
		http.Error(w, "privacy must be public, followers, or private", http.StatusBadRequest)
		return
	}

	if req.Privacy == "private" {
		if err := h.Posts.ValidateAllowedFollowers(userID, req.AllowedUserIDs); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
	} else {
		req.AllowedUserIDs = nil
	}

	post, err := h.Posts.Create(userID, req)
	if err != nil {
		http.Error(w, "failed to create post", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(post)
}

func (h *Handler) GetFeed(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	limit, offset := parsePagination(r)

	posts, err := h.Posts.GetFeed(userID, limit, offset)
	if err != nil {
		http.Error(w, "failed to get feed", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(posts)
}

func (h *Handler) GetUserPosts(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	targetID, err := extractIDFromPath(r.URL.Path, "/users/", "/posts")
	if err != nil {
		http.Error(w, "invalid user id", http.StatusBadRequest)
		return
	}

	limit, offset := parsePagination(r)

	posts, err := h.Posts.GetByUserID(targetID, userID, limit, offset)
	if err != nil {
		http.Error(w, "failed to get posts", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(posts)
}

func (h *Handler) DeletePost(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	postID, err := extractIDFromPath(r.URL.Path, "/posts/", "")
	if err != nil {
		http.Error(w, "invalid post id", http.StatusBadRequest)
		return
	}

	if err := h.Posts.Delete(postID, userID); err != nil {
		http.Error(w, "failed to delete post", http.StatusNotFound)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func parseCreatePostRequest(r *http.Request, uploadService *uploads.Service) (CreatePostRequest, error) {
	contentType := r.Header.Get("Content-Type")
	if strings.Contains(contentType, "multipart/form-data") {
		return parseMultipartPostRequest(r, uploadService)
	}

	var req CreatePostRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		return CreatePostRequest{}, fmt.Errorf("invalid request body")
	}
	return req, nil
}

func parseMultipartPostRequest(r *http.Request, uploadService *uploads.Service) (CreatePostRequest, error) {
	if err := r.ParseMultipartForm(uploads.MaxImageSize + (1 << 20)); err != nil {
		return CreatePostRequest{}, fmt.Errorf("invalid multipart form")
	}

	imageURL, err := saveUploadedImage(r, uploadService, "image", "posts")
	if err != nil {
		return CreatePostRequest{}, err
	}

	return CreatePostRequest{
		Content:        strings.TrimSpace(r.FormValue("content")),
		Privacy:        strings.TrimSpace(r.FormValue("privacy")),
		ImageURL:       imageURL,
		AllowedUserIDs: parseAllowedUserIDs(r.FormValue("allowed_user_ids")),
	}, nil
}

func saveUploadedImage(r *http.Request, uploadService *uploads.Service, fieldName, folder string) (*string, error) {
	file, header, err := r.FormFile(fieldName)
	if err != nil {
		if err == http.ErrMissingFile {
			return nil, nil
		}
		return nil, fmt.Errorf("failed to read uploaded image")
	}

	imageURL, err := uploadService.SaveImage(file, header, folder)
	if err != nil {
		return nil, err
	}

	return &imageURL, nil
}

func parseAllowedUserIDs(raw string) []int64 {
	parts := strings.Split(raw, ",")
	ids := make([]int64, 0, len(parts))
	seen := make(map[int64]struct{}, len(parts))

	for _, part := range parts {
		trimmed := strings.TrimSpace(part)
		if trimmed == "" {
			continue
		}

		id, err := strconv.ParseInt(trimmed, 10, 64)
		if err != nil {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}

	return ids
}

func parsePagination(r *http.Request) (limit, offset int) {
	limit = 20
	offset = 0

	if l := r.URL.Query().Get("limit"); l != "" {
		if v, err := strconv.Atoi(l); err == nil && v > 0 && v <= 100 {
			limit = v
		}
	}
	if o := r.URL.Query().Get("offset"); o != "" {
		if v, err := strconv.Atoi(o); err == nil && v >= 0 {
			offset = v
		}
	}
	return
}

func extractIDFromPath(path, prefix, suffix string) (int64, error) {
	s := strings.TrimPrefix(path, prefix)
	if suffix != "" {
		s = strings.TrimSuffix(s, suffix)
	}
	s = strings.Split(s, "/")[0]
	return strconv.ParseInt(s, 10, 64)
}
