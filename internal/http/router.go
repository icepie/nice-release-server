package http

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"

	"nice-release-server/internal/config"
	"nice-release-server/internal/release"
	"nice-release-server/internal/respond"
)

func NewRouter(cfg config.Config, releaseHandler *release.Handler) *gin.Engine {
	if strings.EqualFold(cfg.Environment, "production") {
		gin.SetMode(gin.ReleaseMode)
	}

	router := gin.New()
	router.Use(gin.Logger())
	router.Use(gin.Recovery())
	router.Use(corsMiddleware(cfg))

	api := router.Group("/api/v1")
	{
		api.GET("/health", func(c *gin.Context) {
			respond.JSONSuccess(c, gin.H{
				"name":        cfg.AppName,
				"environment": cfg.Environment,
				"status":      "ok",
			})
		})

		api.GET("/summary", releaseHandler.GetSummary)
		api.GET("/applications", releaseHandler.ListApplications)
		api.GET("/applications/:id", releaseHandler.GetApplication)
		api.POST("/applications", releaseHandler.CreateApplication)
		api.PUT("/applications/:id", releaseHandler.UpdateApplication)
		api.DELETE("/applications/:id", releaseHandler.DeleteApplication)
		api.GET("/releases", releaseHandler.ListReleases)
		api.POST("/releases", releaseHandler.CreateRelease)
		api.GET("/releases/:id", releaseHandler.GetRelease)
		api.PUT("/releases/:id", releaseHandler.UpdateRelease)
		api.PATCH("/releases/:id/status", releaseHandler.UpdateReleaseStatus)
	}

	registerFrontendRoutes(router, cfg)

	return router
}

func corsMiddleware(cfg config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		if cfg.AllowDevOrigins && cfg.FrontendDevURL != "" {
			c.Header("Access-Control-Allow-Origin", cfg.FrontendDevURL)
			c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
			c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		}

		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}

func registerFrontendRoutes(router *gin.Engine, cfg config.Config) {
	distDir := filepath.Clean(cfg.WebDistDir)
	indexPath := filepath.Join(distDir, "index.html")
	if _, err := os.Stat(indexPath); err != nil {
		return
	}

	router.Static("/assets", filepath.Join(distDir, "assets"))
	router.NoRoute(func(c *gin.Context) {
		if strings.HasPrefix(c.Request.URL.Path, "/api/") {
			respond.JSONError(c, http.StatusNotFound, "resource not found")
			return
		}

		c.File(indexPath)
	})
}
