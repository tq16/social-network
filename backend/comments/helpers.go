package comments

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"social-network/backend/uploads"
)

func extractIDFromPath(path, prefix, suffix string) (int64, error) {
	s := strings.TrimPrefix(path, prefix)
	if suffix != "" {
		s = strings.TrimSuffix(s, suffix)
	}
	s = strings.Split(s, "/")[0]
	return strconv.ParseInt(s, 10, 64)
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
