package release

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"nice-release-server/internal/respond"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) GetSummary(c *gin.Context) {
	respond.JSONSuccess(c, h.service.GetSummary())
}

func (h *Handler) ListApplications(c *gin.Context) {
	respond.JSONSuccess(c, h.service.ListApplications())
}

func (h *Handler) GetApplication(c *gin.Context) {
	entity, err := h.service.GetApplication(c.Param("id"))
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			respond.JSONError(c, http.StatusNotFound, "application not found")
			return
		}

		respond.JSONError(c, http.StatusInternalServerError, "failed to fetch application")
		return
	}

	respond.JSONSuccess(c, entity)
}

func (h *Handler) CreateApplication(c *gin.Context) {
	var input CreateApplicationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respond.JSONError(c, http.StatusBadRequest, "invalid application payload")
		return
	}

	entity, err := h.service.CreateApplication(input)
	if err != nil {
		if errors.Is(err, ErrConflict) {
			respond.JSONError(c, http.StatusConflict, "application slug already exists")
			return
		}

		respond.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	respond.JSONCreated(c, entity)
}

func (h *Handler) UpdateApplication(c *gin.Context) {
	var input UpdateApplicationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respond.JSONError(c, http.StatusBadRequest, "invalid application payload")
		return
	}

	entity, err := h.service.UpdateApplication(c.Param("id"), input)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			respond.JSONError(c, http.StatusNotFound, "application not found")
			return
		}

		if errors.Is(err, ErrConflict) {
			respond.JSONError(c, http.StatusConflict, "application slug already exists")
			return
		}

		respond.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	respond.JSONSuccess(c, entity)
}

func (h *Handler) DeleteApplication(c *gin.Context) {
	err := h.service.DeleteApplication(c.Param("id"))
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			respond.JSONError(c, http.StatusNotFound, "application not found")
			return
		}

		if errors.Is(err, ErrConflict) {
			respond.JSONError(c, http.StatusConflict, "application has releases and cannot be deleted")
			return
		}

		respond.JSONError(c, http.StatusInternalServerError, "failed to delete application")
		return
	}

	c.Status(http.StatusNoContent)
}

func (h *Handler) ListReleases(c *gin.Context) {
	respond.JSONSuccess(c, h.service.ListReleases())
}

func (h *Handler) CreateRelease(c *gin.Context) {
	var input CreateReleaseInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respond.JSONError(c, http.StatusBadRequest, "invalid release payload")
		return
	}

	entity, err := h.service.CreateRelease(input)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			respond.JSONError(c, http.StatusNotFound, "application not found")
			return
		}

		if errors.Is(err, ErrConflict) {
			respond.JSONError(c, http.StatusConflict, "release version already exists in channel")
			return
		}

		respond.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	respond.JSONCreated(c, entity)
}

func (h *Handler) GetRelease(c *gin.Context) {
	entity, err := h.service.GetRelease(c.Param("id"))
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			respond.JSONError(c, http.StatusNotFound, "release not found")
			return
		}

		respond.JSONError(c, http.StatusInternalServerError, "failed to fetch release")
		return
	}

	respond.JSONSuccess(c, entity)
}

func (h *Handler) UpdateRelease(c *gin.Context) {
	var input UpdateReleaseInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respond.JSONError(c, http.StatusBadRequest, "invalid release payload")
		return
	}

	entity, err := h.service.UpdateRelease(c.Param("id"), input)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			respond.JSONError(c, http.StatusNotFound, "release not found")
			return
		}

		if errors.Is(err, ErrConflict) {
			respond.JSONError(c, http.StatusConflict, "release version already exists in channel")
			return
		}

		respond.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	respond.JSONSuccess(c, entity)
}

func (h *Handler) UpdateReleaseStatus(c *gin.Context) {
	var input UpdateReleaseStatusInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respond.JSONError(c, http.StatusBadRequest, "invalid release status payload")
		return
	}

	entity, err := h.service.UpdateReleaseStatus(c.Param("id"), input)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			respond.JSONError(c, http.StatusNotFound, "release not found")
			return
		}

		respond.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	respond.JSONSuccess(c, entity)
}
