package release

import "time"

type Application struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Slug        string    `json:"slug"`
	Platform    string    `json:"platform"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"createdAt"`
}

type Release struct {
	ID            string    `json:"id"`
	ApplicationID string    `json:"applicationId"`
	Version       string    `json:"version"`
	Channel       string    `json:"channel"`
	BuildNumber   int       `json:"buildNumber"`
	Notes         string    `json:"notes"`
	FileName      string    `json:"fileName"`
	FileSize      int64     `json:"fileSize"`
	Checksum      string    `json:"checksum"`
	Status        string    `json:"status"`
	PublishedAt   time.Time `json:"publishedAt"`
	CreatedAt     time.Time `json:"createdAt"`
}

type DashboardSummary struct {
	ApplicationCount int `json:"applicationCount"`
	ReleaseCount     int `json:"releaseCount"`
	DraftCount       int `json:"draftCount"`
	PublishedCount   int `json:"publishedCount"`
	ArchivedCount    int `json:"archivedCount"`
}

type CreateApplicationInput struct {
	Name        string `json:"name"`
	Slug        string `json:"slug"`
	Platform    string `json:"platform"`
	Description string `json:"description"`
}

type UpdateApplicationInput struct {
	Name        string `json:"name"`
	Slug        string `json:"slug"`
	Platform    string `json:"platform"`
	Description string `json:"description"`
}

type CreateReleaseInput struct {
	ApplicationID string `json:"applicationId"`
	Version       string `json:"version"`
	Channel       string `json:"channel"`
	BuildNumber   int    `json:"buildNumber"`
	Notes         string `json:"notes"`
	FileName      string `json:"fileName"`
	FileSize      int64  `json:"fileSize"`
	Checksum      string `json:"checksum"`
	PublishNow    bool   `json:"publishNow"`
}

type UpdateReleaseInput struct {
	Version     string `json:"version"`
	Channel     string `json:"channel"`
	BuildNumber int    `json:"buildNumber"`
	Notes       string `json:"notes"`
	FileName    string `json:"fileName"`
	FileSize    int64  `json:"fileSize"`
	Checksum    string `json:"checksum"`
}

type ReleaseListItem struct {
	Release
	ApplicationName string `json:"applicationName"`
}

type ApplicationReleaseSummary struct {
	ReleaseCount   int    `json:"releaseCount"`
	DraftCount     int    `json:"draftCount"`
	PublishedCount int    `json:"publishedCount"`
	ArchivedCount  int    `json:"archivedCount"`
	LatestVersion  string `json:"latestVersion"`
}

type ApplicationDetail struct {
	Application Application               `json:"application"`
	Summary     ApplicationReleaseSummary `json:"summary"`
	Releases    []ReleaseListItem         `json:"releases"`
}

type UpdateReleaseStatusInput struct {
	Status string `json:"status"`
}
