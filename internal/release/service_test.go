package release

import "testing"

func TestCreateReleaseRequiresBuildNumber(t *testing.T) {
	service := NewService(NewMemoryRepository())

	_, err := service.CreateRelease(CreateReleaseInput{
		ApplicationID: "app_001",
		Version:       "1.0.0",
		Channel:       "stable",
		FileName:      "nice.exe",
	})
	if err == nil {
		t.Fatal("expected validation error")
	}
}

func TestCreateReleasePublishesWhenRequested(t *testing.T) {
	service := NewService(NewMemoryRepository())

	entity, err := service.CreateRelease(CreateReleaseInput{
		ApplicationID: "app_001",
		Version:       "1.5.0",
		Channel:       "stable",
		BuildNumber:   1500,
		FileName:      "nice-desktop-1.5.0.exe",
		PublishNow:    true,
	})
	if err != nil {
		t.Fatalf("expected success, got %v", err)
	}

	if entity.Status != "published" {
		t.Fatalf("expected published status, got %s", entity.Status)
	}

	if entity.PublishedAt.IsZero() {
		t.Fatal("expected published time")
	}
}

func TestCreateApplicationNormalizesSlug(t *testing.T) {
	service := NewService(NewMemoryRepository())

	entity, err := service.CreateApplication(CreateApplicationInput{
		Name:     "Nice Console",
		Slug:     " Nice Console_App ",
		Platform: "windows",
	})
	if err != nil {
		t.Fatalf("expected success, got %v", err)
	}

	if entity.Slug != "nice-console-app" {
		t.Fatalf("expected normalized slug, got %s", entity.Slug)
	}
}

func TestCreateApplicationRejectsDuplicateSlug(t *testing.T) {
	service := NewService(NewMemoryRepository())

	_, err := service.CreateApplication(CreateApplicationInput{
		Name:     "Desktop Duplicate",
		Slug:     "nice-desktop",
		Platform: "windows",
	})
	if err == nil {
		t.Fatal("expected duplicate slug error")
	}
}

func TestUpdateReleaseStatusValidatesStatus(t *testing.T) {
	service := NewService(NewMemoryRepository())

	_, err := service.UpdateReleaseStatus("rel_001", UpdateReleaseStatusInput{Status: "broken"})
	if err == nil {
		t.Fatal("expected validation error")
	}
}

func TestUpdateReleaseStatusPublishesRelease(t *testing.T) {
	service := NewService(NewMemoryRepository())

	entity, err := service.UpdateReleaseStatus("rel_002", UpdateReleaseStatusInput{Status: "published"})
	if err != nil {
		t.Fatalf("expected success, got %v", err)
	}

	if entity.Status != "published" {
		t.Fatalf("expected published status, got %s", entity.Status)
	}

	if entity.PublishedAt.IsZero() {
		t.Fatal("expected published time")
	}
}
