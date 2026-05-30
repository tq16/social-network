package profiles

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
	Profiles *Repository
	Uploads  *uploads.Service
}

type privacyRequest struct {
	IsPrivate bool `json:"is_private"`
}

func (h *Handler) GetMyProfile(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	profile, err := h.Profiles.GetProfile(userID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"profile": profile})
}

func (h *Handler) UpdateMyProfile(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	req, err := h.parseUpdateProfileRequest(r)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, err.Error())
		return
	}

	req.FirstName = strings.TrimSpace(req.FirstName)
	req.LastName = strings.TrimSpace(req.LastName)

	if req.FirstName == "" || req.LastName == "" {
		writeJSONError(w, http.StatusBadRequest, "first_name and last_name are required")
		return
	}

	profile, err := h.Profiles.UpdateOwnProfile(userID, req)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to update profile")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"message": "profile updated",
		"profile": profile,
	})
}

func (h *Handler) parseUpdateProfileRequest(r *http.Request) (UpdateProfileRequest, error) {
	if strings.Contains(r.Header.Get("Content-Type"), "multipart/form-data") {
		return h.parseMultipartUpdateProfileRequest(r)
	}

	var req UpdateProfileRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		return UpdateProfileRequest{}, fmt.Errorf("invalid json body")
	}
	return req, nil
}

func (h *Handler) parseMultipartUpdateProfileRequest(r *http.Request) (UpdateProfileRequest, error) {
	if h.Uploads == nil {
		return UpdateProfileRequest{}, fmt.Errorf("uploads are not configured")
	}
	if err := r.ParseMultipartForm(uploads.MaxImageSize + (1 << 20)); err != nil {
		return UpdateProfileRequest{}, fmt.Errorf("invalid multipart form")
	}

	avatarURL := strings.TrimSpace(r.FormValue("avatar_url"))
	file, header, err := r.FormFile("avatar_file")
	if err != nil && err != http.ErrMissingFile {
		return UpdateProfileRequest{}, fmt.Errorf("failed to read uploaded image")
	}
	if err == nil {
		savedURL, saveErr := h.Uploads.SaveImage(file, header, "avatars")
		if saveErr != nil {
			return UpdateProfileRequest{}, saveErr
		}
		avatarURL = savedURL
	}

	isPrivate := r.FormValue("is_private") == "true" || r.FormValue("is_private") == "1" || r.FormValue("is_private") == "on"

	return UpdateProfileRequest{
		FirstName: strings.TrimSpace(r.FormValue("first_name")),
		LastName:  strings.TrimSpace(r.FormValue("last_name")),
		Nickname:  strings.TrimSpace(r.FormValue("nickname")),
		AboutMe:   strings.TrimSpace(r.FormValue("about_me")),
		AvatarURL: avatarURL,
		IsPrivate: &isPrivate,
	}, nil
}

func (h *Handler) UpdateMyPrivacy(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	var req privacyRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	if err := h.Profiles.SetPrivacy(userID, req.IsPrivate); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to update privacy")
		return
	}

	profile, err := h.Profiles.GetProfile(userID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"message": "privacy updated",
		"profile": profile,
	})
}

func (h *Handler) GetUserProfile(w http.ResponseWriter, r *http.Request) {
	viewerID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	targetID, err := extractIDFromPath(r.URL.Path, "/profiles/")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	profile, err := h.Profiles.GetProfile(viewerID, targetID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load profile")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"profile": profile})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func extractIDFromPath(path, prefix string) (int64, error) {
	s := strings.TrimPrefix(path, prefix)
	s = strings.Split(s, "/")[0]
	return strconv.ParseInt(s, 10, 64)
}
