package uploads

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

const MaxImageSize = 5 << 20 // 5 MB

type Service struct {
	BaseDir string
}

func NewService(baseDir string) *Service {
	return &Service{BaseDir: baseDir}
}

func (s *Service) SaveImage(file multipart.File, header *multipart.FileHeader, folder string) (string, error) {
	defer file.Close()

	if header.Size > MaxImageSize {
		return "", fmt.Errorf("image must be 5MB or smaller")
	}

	buffer := make([]byte, 512)
	n, err := file.Read(buffer)
	if err != nil && !errors.Is(err, io.EOF) {
		return "", fmt.Errorf("read image header: %w", err)
	}

	contentType := http.DetectContentType(buffer[:n])
	extension, ok := allowedExtension(contentType)
	if !ok {
		return "", fmt.Errorf("only JPEG, PNG, and GIF images are allowed")
	}

	if _, err := file.Seek(0, io.SeekStart); err != nil {
		return "", fmt.Errorf("reset image reader: %w", err)
	}

	targetDir := filepath.Join(s.BaseDir, folder)
	if err := os.MkdirAll(targetDir, 0o755); err != nil {
		return "", fmt.Errorf("create upload directory: %w", err)
	}

	filename, err := randomFilename(extension)
	if err != nil {
		return "", fmt.Errorf("generate image filename: %w", err)
	}

	fullPath := filepath.Join(targetDir, filename)
	destination, err := os.Create(fullPath)
	if err != nil {
		return "", fmt.Errorf("create image file: %w", err)
	}
	defer destination.Close()

	if _, err := io.Copy(destination, io.LimitReader(file, MaxImageSize+1)); err != nil {
		return "", fmt.Errorf("save image file: %w", err)
	}

	return "/" + filepath.ToSlash(filepath.Join("uploads", folder, filename)), nil
}

func allowedExtension(contentType string) (string, bool) {
	switch strings.ToLower(contentType) {
	case "image/jpeg":
		return ".jpg", true
	case "image/png":
		return ".png", true
	case "image/gif":
		return ".gif", true
	default:
		return "", false
	}
}

func randomFilename(extension string) (string, error) {
	buffer := make([]byte, 16)
	if _, err := rand.Read(buffer); err != nil {
		return "", err
	}

	return hex.EncodeToString(buffer) + extension, nil
}
