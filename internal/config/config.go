package config

import (
	"os"
	"strconv"
	"strings"
)

type Config struct {
	AppName         string
	Environment     string
	HTTPPort        int
	DataFile        string
	WebDistDir      string
	FrontendDevURL  string
	AllowDevOrigins bool
}

func Load() Config {
	return Config{
		AppName:         getEnv("APP_NAME", "Nice Release Server"),
		Environment:     getEnv("APP_ENV", "development"),
		HTTPPort:        getEnvAsInt("HTTP_PORT", 8080),
		DataFile:        getEnv("DATA_FILE", "data/store.json"),
		WebDistDir:      getEnv("WEB_DIST_DIR", "web/dist"),
		FrontendDevURL:  getEnv("FRONTEND_DEV_URL", "http://localhost:5173"),
		AllowDevOrigins: strings.EqualFold(getEnv("ALLOW_DEV_ORIGIN", "true"), "true"),
	}
}

func getEnv(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok && strings.TrimSpace(value) != "" {
		return value
	}

	return fallback
}

func getEnvAsInt(key string, fallback int) int {
	value, ok := os.LookupEnv(key)
	if !ok || strings.TrimSpace(value) == "" {
		return fallback
	}

	parsed, err := strconv.Atoi(value)
	if err != nil {
		return fallback
	}

	return parsed
}
