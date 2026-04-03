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
	normalized, err := s.validateApplicationInput(UpdateApplicationInput{
		Name:        input.Name,
		Slug:        input.Slug,
		Platform:    input.Platform,
		Description: input.Description,
	})
	if err != nil {
		return Application{}, err
	}

	return s.repository.CreateApplication(CreateApplicationInput{
		Name:        normalized.Name,
		Slug:        normalized.Slug,
		Platform:    normalized.Platform,
		Description: normalized.Description,
	})
}

func (s *Service) UpdateApplication(id string, input UpdateApplicationInput) (Application, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return Application{}, errors.New("application id is required")
	}

	normalized, err := s.validateApplicationInput(input)
	if err != nil {
		return Application{}, err
	}

	return s.repository.UpdateApplication(id, normalized)
}

func (s *Service) DeleteApplication(id string) error {
	id = strings.TrimSpace(id)
	if id == "" {
		return errors.New("application id is required")
	}

	return s.repository.DeleteApplication(id)
}

func normalizeApplicationInput(input UpdateApplicationInput) UpdateApplicationInput {
	input.Name = strings.TrimSpace(input.Name)
	input.Slug = normalizeSlug(input.Slug)
	input.Platform = strings.TrimSpace(strings.ToLower(input.Platform))
	input.Description = strings.TrimSpace(input.Description)

	return input
}

func (s *Service) validateApplicationInput(input UpdateApplicationInput) (UpdateApplicationInput, error) {
	input = normalizeApplicationInput(input)

	switch {
	case input.Name == "":
		return UpdateApplicationInput{}, errors.New("application name is required")
	case input.Slug == "":
		return UpdateApplicationInput{}, errors.New("application slug is required")
	case input.Platform == "":
		return UpdateApplicationInput{}, errors.New("application platform is required")
	}

	return input, nil
}

func (s *Service) ListReleases() []ReleaseListItem {
	return s.repository.ListReleases()
}

func (s *Service) CreateRelease(input CreateReleaseInput) (Release, error) {
	normalized, err := s.validateReleaseInput(UpdateReleaseInput{
		Version:     input.Version,
		Channel:     input.Channel,
		BuildNumber: input.BuildNumber,
		Notes:       input.Notes,
		FileName:    input.FileName,
		FileSize:    input.FileSize,
		Checksum:    input.Checksum,
	})
	if err != nil {
		return Release{}, err
	}

	input.ApplicationID = strings.TrimSpace(input.ApplicationID)
	input.Version = normalized.Version
	input.Channel = normalized.Channel
	input.BuildNumber = normalized.BuildNumber
	input.Notes = normalized.Notes
	input.FileName = normalized.FileName
	input.FileSize = normalized.FileSize
	input.Checksum = normalized.Checksum

	if input.ApplicationID == "" {
		return Release{}, errors.New("application id is required")
	}

	return s.repository.CreateRelease(input)
}

func (s *Service) GetRelease(id string) (ReleaseListItem, error) {
	return s.repository.GetRelease(strings.TrimSpace(id))
}

func (s *Service) UpdateRelease(id string, input UpdateReleaseInput) (Release, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return Release{}, errors.New("release id is required")
	}

	normalized, err := s.validateReleaseInput(input)
	if err != nil {
		return Release{}, err
	}

	return s.repository.UpdateRelease(id, normalized)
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

func (s *Service) validateReleaseInput(input UpdateReleaseInput) (UpdateReleaseInput, error) {
	input.Version = strings.TrimSpace(input.Version)
	input.Channel = strings.TrimSpace(strings.ToLower(input.Channel))
	input.Notes = strings.TrimSpace(input.Notes)
	input.FileName = strings.TrimSpace(input.FileName)
	input.Checksum = strings.TrimSpace(input.Checksum)

	switch {
	case input.Version == "":
		return UpdateReleaseInput{}, errors.New("release version is required")
	case input.Channel == "":
		return UpdateReleaseInput{}, errors.New("release channel is required")
	case input.FileName == "":
		return UpdateReleaseInput{}, errors.New("release file name is required")
	case input.BuildNumber <= 0:
		return UpdateReleaseInput{}, errors.New("build number must be greater than 0")
	}

	return input, nil
}
