package groupposts

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"social-network/backend/auth"
	"social-network/backend/groups"
	"social-network/backend/uploads"
)

type Handler struct {
	Posts   *Repository
	Groups  *groups.Repository
	Uploads *uploads.Service
}

func NewHandler(posts *Repository, groupRepo *groups.Repository, uploadsService *uploads.Service) *Handler {
	return &Handler{Posts: posts, Groups: groupRepo, Uploads: uploadsService}
}

func (h *Handler) ListGroupPosts(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	groupID, err := parseRouteID(r)
	if err != nil {
		http.Error(w, "invalid group id", http.StatusBadRequest)
		return
	}

	if err := h.requireGroupMember(groupID, userID); err != nil {
		http.Error(w, err.Error(), http.StatusForbidden)
		return
	}

	posts, err := h.Posts.ListPosts(groupID)
	if err != nil {
		http.Error(w, "failed to load group posts", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]any{"posts": posts})
}

func (h *Handler) CreateGroupPost(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	groupID, err := parseRouteID(r)
	if err != nil {
		http.Error(w, "invalid group id", http.StatusBadRequest)
		return
	}

	if err := h.requireGroupMember(groupID, userID); err != nil {
		http.Error(w, err.Error(), http.StatusForbidden)
		return
	}

	content, imageURL, err := parseMultipartContent(r, h.Uploads, "group-posts")
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	if content == "" && imageURL == nil {
		http.Error(w, "post content or image is required", http.StatusBadRequest)
		return
	}

	post, err := h.Posts.CreatePost(groupID, userID, content, imageURL)
	if err != nil {
		http.Error(w, "failed to create group post", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(map[string]any{"post": post})
}

func (h *Handler) DeleteGroupPost(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	postID, err := parseRouteID(r)
	if err != nil {
		http.Error(w, "invalid group post id", http.StatusBadRequest)
		return
	}

	if err := h.Posts.DeletePost(postID, userID); err != nil {
		http.Error(w, "failed to delete group post", http.StatusNotFound)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) ListComments(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	postID, err := parseRouteID(r)
	if err != nil {
		http.Error(w, "invalid group post id", http.StatusBadRequest)
		return
	}

	groupID, err := h.Posts.GetGroupIDByPost(postID)
	if err != nil {
		http.Error(w, "failed to load comments", http.StatusInternalServerError)
		return
	}
	if err := h.requireGroupMember(groupID, userID); err != nil {
		http.Error(w, err.Error(), http.StatusForbidden)
		return
	}

	comments, err := h.Posts.ListComments(postID)
	if err != nil {
		http.Error(w, "failed to load comments", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]any{"comments": comments})
}

func (h *Handler) CreateComment(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	postID, err := parseRouteID(r)
	if err != nil {
		http.Error(w, "invalid group post id", http.StatusBadRequest)
		return
	}

	groupID, err := h.Posts.GetGroupIDByPost(postID)
	if err != nil {
		http.Error(w, "failed to create comment", http.StatusInternalServerError)
		return
	}
	if err := h.requireGroupMember(groupID, userID); err != nil {
		http.Error(w, err.Error(), http.StatusForbidden)
		return
	}

	content, imageURL, err := parseMultipartContent(r, h.Uploads, "group-comments")
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	if content == "" && imageURL == nil {
		http.Error(w, "comment content or image is required", http.StatusBadRequest)
		return
	}

	comment, err := h.Posts.CreateComment(postID, userID, content, imageURL)
	if err != nil {
		http.Error(w, "failed to create comment", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(map[string]any{"comment": comment})
}

func (h *Handler) requireGroupMember(groupID, userID int64) error {
	isMember, err := h.Groups.IsMember(groupID, userID)
	if err != nil {
		return err
	}
	if !isMember {
		return fmt.Errorf("only group members can access group posts")
	}
	return nil
}

func parseRouteID(r *http.Request) (int64, error) {
	return strconv.ParseInt(r.PathValue("id"), 10, 64)
}

func parseMultipartContent(r *http.Request, uploadService *uploads.Service, folder string) (string, *string, error) {
	if err := r.ParseMultipartForm(uploads.MaxImageSize + (1 << 20)); err != nil {
		return "", nil, err
	}

	content := strings.TrimSpace(r.FormValue("content"))
	file, header, err := r.FormFile("image")
	if err != nil {
		if err == http.ErrMissingFile {
			return content, nil, nil
		}
		return "", nil, err
	}

	imageURL, err := uploadService.SaveImage(file, header, folder)
	if err != nil {
		return "", nil, err
	}

	return content, &imageURL, nil
}
