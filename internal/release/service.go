package release

import (
	"errors"
	"strings"
)

type Service struct {
	repository Repository
}

func NewService(repository Repository) *Service {
	return &Service{repository: repository}
}

func (s *Service) GetSummary() DashboardSummary {
	return s.repository.GetSummary()
}

func (s *Service) ListApplications() []Application {
	return s.repository.ListApplications()
}

func (s *Service) GetApplication(id string) (ApplicationDetail, error) {
	return s.repository.GetApplication(strings.TrimSpace(id))
}

func (s *Service) CreateApplication(input CreateApplicationInput) (Application, error) {
	input.Name = strings.TrimSpace(input.Name)
	input.Slug = normalizeSlug(input.Slug)
	input.Platform = strings.TrimSpace(strings.ToLower(input.Platform))
	input.Description = strings.TrimSpace(input.Description)

	switch {
	case input.Name == "":
		return Application{}, errors.New("application name is required")
	case input.Slug == "":
		return Application{}, errors.New("application slug is required")
	case input.Platform == "":
		return Application{}, errors.New("application platform is required")
	}

	return s.repository.CreateApplication(input)
}

func (s *Service) ListReleases() []ReleaseListItem {
	return s.repository.ListReleases()
}

func (s *Service) CreateRelease(input CreateReleaseInput) (Release, error) {
	input.ApplicationID = strings.TrimSpace(input.ApplicationID)
	input.Version = strings.TrimSpace(input.Version)
	input.Channel = strings.TrimSpace(strings.ToLower(input.Channel))
	input.Notes = strings.TrimSpace(input.Notes)
	input.FileName = strings.TrimSpace(input.FileName)
	input.Checksum = strings.TrimSpace(input.Checksum)

	switch {
	case input.ApplicationID == "":
		return Release{}, errors.New("application id is required")
	case input.Version == "":
		return Release{}, errors.New("release version is required")
	case input.Channel == "":
		return Release{}, errors.New("release channel is required")
	case input.FileName == "":
		return Release{}, errors.New("release file name is required")
	case input.BuildNumber <= 0:
		return Release{}, errors.New("build number must be greater than 0")
	}

	return s.repository.CreateRelease(input)
}

func (s *Service) GetRelease(id string) (ReleaseListItem, error) {
	return s.repository.GetRelease(strings.TrimSpace(id))
}

func (s *Service) UpdateReleaseStatus(id string, input UpdateReleaseStatusInput) (Release, error) {
	id = strings.TrimSpace(id)
	input.Status = strings.TrimSpace(strings.ToLower(input.Status))

	switch {
	case id == "":
		return Release{}, errors.New("release id is required")
	case input.Status == "":
		return Release{}, errors.New("release status is required")
	case input.Status != "draft" && input.Status != "published" && input.Status != "archived":
		return Release{}, errors.New("unsupported release status")
	}

	return s.repository.UpdateReleaseStatus(id, input.Status)
}

func normalizeSlug(value string) string {
	value = strings.TrimSpace(strings.ToLower(value))
	value = strings.ReplaceAll(value, "_", "-")
	value = strings.ReplaceAll(value, " ", "-")

	var builder strings.Builder
	lastDash := false
	for _, char := range value {
		isLower := char >= 'a' && char <= 'z'
		isNumber := char >= '0' && char <= '9'
		if isLower || isNumber {
			builder.WriteRune(char)
			lastDash = false
			continue
		}

		if char == '-' && !lastDash {
			builder.WriteRune('-')
			lastDash = true
		}
	}

	return strings.Trim(builder.String(), "-")
}
