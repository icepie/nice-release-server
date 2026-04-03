package app

import (
	"fmt"
	"net/http"

	"nice-release-server/internal/config"
	apphttp "nice-release-server/internal/http"
	"nice-release-server/internal/release"
)

type App struct {
	server *http.Server
	config config.Config
}

func New() (*App, error) {
	cfg := config.Load()

	releaseRepo, err := release.NewFileRepository(cfg.DataFile)
	if err != nil {
		return nil, err
	}

	releaseService := release.NewService(releaseRepo)
	router := apphttp.NewRouter(cfg, release.NewHandler(releaseService))

	return &App{
		server: &http.Server{
			Addr:    fmt.Sprintf(":%d", cfg.HTTPPort),
			Handler: router,
		},
		config: cfg,
	}, nil
}

func (a *App) Run() error {
	return a.server.ListenAndServe()
}
