package release

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"time"
)

var ErrNotFound = errors.New("resource not found")
var ErrConflict = errors.New("resource already exists")

type Repository interface {
	ListApplications() []Application
	CreateApplication(input CreateApplicationInput) (Application, error)
	UpdateApplication(id string, input UpdateApplicationInput) (Application, error)
	DeleteApplication(id string) error
	GetApplication(id string) (ApplicationDetail, error)
	ListReleases() []ReleaseListItem
	CreateRelease(input CreateReleaseInput) (Release, error)
	GetRelease(id string) (ReleaseListItem, error)
	UpdateRelease(id string, input UpdateReleaseInput) (Release, error)
	UpdateReleaseStatus(id string, status string) (Release, error)
	GetSummary() DashboardSummary
}

type seedState struct {
	Applications []Application `json:"applications"`
	Releases     []Release     `json:"releases"`
}

type MemoryRepository struct {
	mu           sync.RWMutex
	applications []Application
	releases     []Release
}

type FileRepository struct {
	mu    sync.RWMutex
	path  string
	state seedState
}

func NewMemoryRepository() *MemoryRepository {
	state := newSeedState(time.Now())

	return &MemoryRepository{
		applications: state.Applications,
		releases:     state.Releases,
	}
}

func NewFileRepository(path string) (*FileRepository, error) {
	repository := &FileRepository{path: path}
	if err := repository.load(); err != nil {
		return nil, err
	}

	return repository, nil
}

func (r *MemoryRepository) ListApplications() []Application {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return slices.Clone(r.applications)
}

func (r *MemoryRepository) CreateApplication(input CreateApplicationInput) (Application, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if hasApplicationSlug(r.applications, input.Slug) {
		return Application{}, ErrConflict
	}

	entity := Application{
		ID:          nextApplicationID(len(r.applications) + 1),
		Name:        input.Name,
		Slug:        input.Slug,
		Platform:    input.Platform,
		Description: input.Description,
		CreatedAt:   time.Now(),
	}

	r.applications = append(r.applications, entity)

	return entity, nil
}

func (r *MemoryRepository) UpdateApplication(id string, input UpdateApplicationInput) (Application, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	for index, entity := range r.applications {
		if entity.ID != id {
			continue
		}

		if hasApplicationSlugExcept(r.applications, input.Slug, id) {
			return Application{}, ErrConflict
		}

		r.applications[index].Name = input.Name
		r.applications[index].Slug = input.Slug
		r.applications[index].Platform = input.Platform
		r.applications[index].Description = input.Description

		return r.applications[index], nil
	}

	return Application{}, ErrNotFound
}

func (r *MemoryRepository) DeleteApplication(id string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if hasReleaseForApplication(r.releases, id) {
		return ErrConflict
	}

	for index, entity := range r.applications {
		if entity.ID != id {
			continue
		}

		r.applications = append(r.applications[:index], r.applications[index+1:]...)
		return nil
	}

	return ErrNotFound
}

func (r *MemoryRepository) ListReleases() []ReleaseListItem {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return listReleaseItems(r.applications, r.releases)
}

func (r *MemoryRepository) GetApplication(id string) (ApplicationDetail, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return buildApplicationDetail(r.applications, r.releases, id)
}

func (r *MemoryRepository) CreateRelease(input CreateReleaseInput) (Release, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if !hasApplicationID(r.applications, input.ApplicationID) {
		return Release{}, ErrNotFound
	}

	if hasReleaseVersion(r.releases, input.ApplicationID, input.Version, input.Channel) {
		return Release{}, ErrConflict
	}

	entity := buildReleaseEntity(len(r.releases)+1, input)
	r.releases = append(r.releases, entity)

	return entity, nil
}

func (r *MemoryRepository) GetRelease(id string) (ReleaseListItem, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return findReleaseItem(r.applications, r.releases, id)
}

func (r *MemoryRepository) UpdateRelease(id string, input UpdateReleaseInput) (Release, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	for index, entity := range r.releases {
		if entity.ID != id {
			continue
		}

		if hasReleaseVersionExcept(r.releases, entity.ApplicationID, input.Version, input.Channel, id) {
			return Release{}, ErrConflict
		}

		r.releases[index].Version = input.Version
		r.releases[index].Channel = input.Channel
		r.releases[index].BuildNumber = input.BuildNumber
		r.releases[index].Notes = input.Notes
		r.releases[index].FileName = input.FileName
		r.releases[index].FileSize = input.FileSize
		r.releases[index].Checksum = input.Checksum

		return r.releases[index], nil
	}

	return Release{}, ErrNotFound
}

func (r *MemoryRepository) UpdateReleaseStatus(id string, status string) (Release, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	for index, item := range r.releases {
		if item.ID != id {
			continue
		}

		r.releases[index].Status = status
		if status == "published" {
			r.releases[index].PublishedAt = time.Now()
		}
		if status == "draft" {
			r.releases[index].PublishedAt = time.Time{}
		}

		return r.releases[index], nil
	}

	return Release{}, ErrNotFound
}

func (r *MemoryRepository) GetSummary() DashboardSummary {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return buildSummary(r.applications, r.releases)
}

func (r *FileRepository) ListApplications() []Application {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return slices.Clone(r.state.Applications)
}

func (r *FileRepository) CreateApplication(input CreateApplicationInput) (Application, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if hasApplicationSlug(r.state.Applications, input.Slug) {
		return Application{}, ErrConflict
	}

	entity := Application{
		ID:          nextApplicationID(len(r.state.Applications) + 1),
		Name:        input.Name,
		Slug:        input.Slug,
		Platform:    input.Platform,
		Description: input.Description,
		CreatedAt:   time.Now(),
	}

	r.state.Applications = append(r.state.Applications, entity)
	if err := r.saveLocked(); err != nil {
		r.state.Applications = r.state.Applications[:len(r.state.Applications)-1]
		return Application{}, err
	}

	return entity, nil
}

func (r *FileRepository) UpdateApplication(id string, input UpdateApplicationInput) (Application, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	for index, entity := range r.state.Applications {
		if entity.ID != id {
			continue
		}

		if hasApplicationSlugExcept(r.state.Applications, input.Slug, id) {
			return Application{}, ErrConflict
		}

		previous := r.state.Applications[index]
		r.state.Applications[index].Name = input.Name
		r.state.Applications[index].Slug = input.Slug
		r.state.Applications[index].Platform = input.Platform
		r.state.Applications[index].Description = input.Description

		if err := r.saveLocked(); err != nil {
			r.state.Applications[index] = previous
			return Application{}, err
		}

		return r.state.Applications[index], nil
	}

	return Application{}, ErrNotFound
}

func (r *FileRepository) DeleteApplication(id string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if hasReleaseForApplication(r.state.Releases, id) {
		return ErrConflict
	}

	for index, entity := range r.state.Applications {
		if entity.ID != id {
			continue
		}

		previous := slices.Clone(r.state.Applications)
		r.state.Applications = append(r.state.Applications[:index], r.state.Applications[index+1:]...)
		if err := r.saveLocked(); err != nil {
			r.state.Applications = previous
			return err
		}

		return nil
	}

	return ErrNotFound
}

func (r *FileRepository) ListReleases() []ReleaseListItem {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return listReleaseItems(r.state.Applications, r.state.Releases)
}

func (r *FileRepository) GetApplication(id string) (ApplicationDetail, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return buildApplicationDetail(r.state.Applications, r.state.Releases, id)
}

func (r *FileRepository) CreateRelease(input CreateReleaseInput) (Release, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if !hasApplicationID(r.state.Applications, input.ApplicationID) {
		return Release{}, ErrNotFound
	}

	if hasReleaseVersion(r.state.Releases, input.ApplicationID, input.Version, input.Channel) {
		return Release{}, ErrConflict
	}

	entity := buildReleaseEntity(len(r.state.Releases)+1, input)
	r.state.Releases = append(r.state.Releases, entity)
	if err := r.saveLocked(); err != nil {
		r.state.Releases = r.state.Releases[:len(r.state.Releases)-1]
		return Release{}, err
	}

	return entity, nil
}

func (r *FileRepository) GetRelease(id string) (ReleaseListItem, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return findReleaseItem(r.state.Applications, r.state.Releases, id)
}

func (r *FileRepository) UpdateRelease(id string, input UpdateReleaseInput) (Release, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	for index, entity := range r.state.Releases {
		if entity.ID != id {
			continue
		}

		if hasReleaseVersionExcept(r.state.Releases, entity.ApplicationID, input.Version, input.Channel, id) {
			return Release{}, ErrConflict
		}

		previous := r.state.Releases[index]
		r.state.Releases[index].Version = input.Version
		r.state.Releases[index].Channel = input.Channel
		r.state.Releases[index].BuildNumber = input.BuildNumber
		r.state.Releases[index].Notes = input.Notes
		r.state.Releases[index].FileName = input.FileName
		r.state.Releases[index].FileSize = input.FileSize
		r.state.Releases[index].Checksum = input.Checksum

		if err := r.saveLocked(); err != nil {
			r.state.Releases[index] = previous
			return Release{}, err
		}

		return r.state.Releases[index], nil
	}

	return Release{}, ErrNotFound
}

func (r *FileRepository) UpdateReleaseStatus(id string, status string) (Release, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	for index, item := range r.state.Releases {
		if item.ID != id {
			continue
		}

		previous := r.state.Releases[index]
		r.state.Releases[index].Status = status
		if status == "published" {
			r.state.Releases[index].PublishedAt = time.Now()
		}
		if status == "draft" {
			r.state.Releases[index].PublishedAt = time.Time{}
		}

		if err := r.saveLocked(); err != nil {
			r.state.Releases[index] = previous
			return Release{}, err
		}

		return r.state.Releases[index], nil
	}

	return Release{}, ErrNotFound
}

func (r *FileRepository) GetSummary() DashboardSummary {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return buildSummary(r.state.Applications, r.state.Releases)
}

func (r *FileRepository) load() error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if err := os.MkdirAll(filepath.Dir(r.path), 0o755); err != nil {
		return fmt.Errorf("create data dir: %w", err)
	}

	content, err := os.ReadFile(r.path)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			r.state = newSeedState(time.Now())
			return r.saveLocked()
		}

		return fmt.Errorf("read data file: %w", err)
	}

	if len(strings.TrimSpace(string(content))) == 0 {
		r.state = newSeedState(time.Now())
		return r.saveLocked()
	}

	if err := json.Unmarshal(content, &r.state); err != nil {
		return fmt.Errorf("decode data file: %w", err)
	}

	return nil
}

func (r *FileRepository) saveLocked() error {
	payload, err := json.MarshalIndent(r.state, "", "  ")
	if err != nil {
		return fmt.Errorf("encode data file: %w", err)
	}

	if err := os.WriteFile(r.path, append(payload, '\n'), 0o644); err != nil {
		return fmt.Errorf("write data file: %w", err)
	}

	return nil
}

func newSeedState(now time.Time) seedState {
	applications := []Application{
		{
			ID:          "app_001",
			Name:        "Nice Desktop",
			Slug:        "nice-desktop",
			Platform:    "windows",
			Description: "Windows 客户端发布主线。",
			CreatedAt:   now.Add(-72 * time.Hour),
		},
		{
			ID:          "app_002",
			Name:        "Nice Mobile",
			Slug:        "nice-mobile",
			Platform:    "android",
			Description: "Android 安装包与灰度发布。",
			CreatedAt:   now.Add(-48 * time.Hour),
		},
	}

	releases := []Release{
		{
			ID:            "rel_001",
			ApplicationID: "app_001",
			Version:       "1.4.0",
			Channel:       "stable",
			BuildNumber:   1400,
			Notes:         "桌面端首个稳定版结构样例。",
			FileName:      "nice-desktop-1.4.0.exe",
			FileSize:      128734003,
			Checksum:      "f1a62925f502a7f9",
			Status:        "published",
			PublishedAt:   now.Add(-24 * time.Hour),
			CreatedAt:     now.Add(-26 * time.Hour),
		},
		{
			ID:            "rel_002",
			ApplicationID: "app_002",
			Version:       "2.0.0-beta.2",
			Channel:       "beta",
			BuildNumber:   2002,
			Notes:         "移动端 Beta 渠道占位数据。",
			FileName:      "nice-mobile-2.0.0-beta.2.apk",
			FileSize:      78340031,
			Checksum:      "4dd862f1451730b7",
			Status:        "draft",
			CreatedAt:     now.Add(-6 * time.Hour),
		},
	}

	return seedState{
		Applications: applications,
		Releases:     releases,
	}
}

func buildReleaseEntity(next int, input CreateReleaseInput) Release {
	now := time.Now()
	status := "draft"
	publishedAt := time.Time{}
	if input.PublishNow {
		status = "published"
		publishedAt = now
	}

	return Release{
		ID:            fmt.Sprintf("rel_%03d", next),
		ApplicationID: input.ApplicationID,
		Version:       input.Version,
		Channel:       input.Channel,
		BuildNumber:   input.BuildNumber,
		Notes:         input.Notes,
		FileName:      input.FileName,
		FileSize:      input.FileSize,
		Checksum:      input.Checksum,
		Status:        status,
		PublishedAt:   publishedAt,
		CreatedAt:     now,
	}
}

func listReleaseItems(applications []Application, releases []Release) []ReleaseListItem {
	items := make([]ReleaseListItem, 0, len(releases))
	for _, item := range releases {
		items = append(items, ReleaseListItem{
			Release:         item,
			ApplicationName: applicationName(applications, item.ApplicationID),
		})
	}

	slices.SortFunc(items, func(a, b ReleaseListItem) int {
		return b.CreatedAt.Compare(a.CreatedAt)
	})

	return items
}

func findReleaseItem(applications []Application, releases []Release, id string) (ReleaseListItem, error) {
	for _, item := range releases {
		if item.ID == id {
			return ReleaseListItem{
				Release:         item,
				ApplicationName: applicationName(applications, item.ApplicationID),
			}, nil
		}
	}

	return ReleaseListItem{}, ErrNotFound
}

func buildSummary(applications []Application, releases []Release) DashboardSummary {
	summary := DashboardSummary{
		ApplicationCount: len(applications),
		ReleaseCount:     len(releases),
	}

	for _, item := range releases {
		switch item.Status {
		case "draft":
			summary.DraftCount++
		case "published":
			summary.PublishedCount++
		case "archived":
			summary.ArchivedCount++
		}
	}

	return summary
}

func buildApplicationDetail(applications []Application, releases []Release, id string) (ApplicationDetail, error) {
	application, ok := findApplication(applications, id)
	if !ok {
		return ApplicationDetail{}, ErrNotFound
	}

	items := make([]ReleaseListItem, 0)
	summary := ApplicationReleaseSummary{}
	for _, item := range releases {
		if item.ApplicationID != id {
			continue
		}

		summary.ReleaseCount++
		switch item.Status {
		case "draft":
			summary.DraftCount++
		case "published":
			summary.PublishedCount++
		case "archived":
			summary.ArchivedCount++
		}

		items = append(items, ReleaseListItem{
			Release:         item,
			ApplicationName: application.Name,
		})
	}

	slices.SortFunc(items, func(a, b ReleaseListItem) int {
		return b.CreatedAt.Compare(a.CreatedAt)
	})

	if len(items) > 0 {
		summary.LatestVersion = items[0].Version
	}

	return ApplicationDetail{
		Application: application,
		Summary:     summary,
		Releases:    items,
	}, nil
}

func hasApplicationID(applications []Application, id string) bool {
	for _, app := range applications {
		if app.ID == id {
			return true
		}
	}

	return false
}

func hasApplicationSlug(applications []Application, slug string) bool {
	for _, app := range applications {
		if app.Slug == slug {
			return true
		}
	}

	return false
}

func hasApplicationSlugExcept(applications []Application, slug string, exceptID string) bool {
	for _, app := range applications {
		if app.ID != exceptID && app.Slug == slug {
			return true
		}
	}

	return false
}

func hasReleaseVersion(releases []Release, applicationID string, version string, channel string) bool {
	for _, release := range releases {
		if release.ApplicationID == applicationID && release.Version == version && release.Channel == channel {
			return true
		}
	}

	return false
}

func hasReleaseVersionExcept(releases []Release, applicationID string, version string, channel string, exceptID string) bool {
	for _, release := range releases {
		if release.ID != exceptID && release.ApplicationID == applicationID && release.Version == version && release.Channel == channel {
			return true
		}
	}

	return false
}

func hasReleaseForApplication(releases []Release, applicationID string) bool {
	for _, release := range releases {
		if release.ApplicationID == applicationID {
			return true
		}
	}

	return false
}

func applicationName(applications []Application, id string) string {
	for _, app := range applications {
		if app.ID == id {
			return app.Name
		}
	}

	return "Unknown"
}

func nextApplicationID(next int) string {
	return fmt.Sprintf("app_%03d", next)
}

func findApplication(applications []Application, id string) (Application, bool) {
	for _, app := range applications {
		if app.ID == id {
			return app, true
		}
	}

	return Application{}, false
}
