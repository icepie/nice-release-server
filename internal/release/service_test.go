package release

import (
	"errors"
	"testing"
)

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

func TestUpdateApplicationNormalizesFields(t *testing.T) {
	service := NewService(NewMemoryRepository())

	entity, err := service.UpdateApplication("app_001", UpdateApplicationInput{
		Name:        " Nice Desktop Pro ",
		Slug:        " Nice Desktop Pro ",
		Platform:    "Windows",
		Description: " 主发行桌面客户端 ",
	})
	if err != nil {
		t.Fatalf("expected success, got %v", err)
	}

	if entity.Name != "Nice Desktop Pro" {
		t.Fatalf("expected trimmed name, got %q", entity.Name)
	}

	if entity.Slug != "nice-desktop-pro" {
		t.Fatalf("expected normalized slug, got %q", entity.Slug)
	}

	if entity.Platform != "windows" {
		t.Fatalf("expected normalized platform, got %q", entity.Platform)
	}
}

func TestDeleteApplicationRejectsWhenReleasesExist(t *testing.T) {
	service := NewService(NewMemoryRepository())

	err := service.DeleteApplication("app_001")
	if err == nil {
		t.Fatal("expected conflict error")
	}

	if !errors.Is(err, ErrConflict) {
		t.Fatalf("expected ErrConflict, got %v", err)
	}
}

func TestUpdateReleaseUpdatesMetadata(t *testing.T) {
	service := NewService(NewMemoryRepository())

	entity, err := service.UpdateRelease("rel_002", UpdateReleaseInput{
		Version:     "2.0.0-beta.3",
		Channel:     "BETA",
		BuildNumber: 2003,
		Notes:       " 新的 Beta 版本 ",
		FileName:    " nice-mobile-2.0.0-beta.3.apk ",
		FileSize:    88340031,
		Checksum:    " abcd1234 ",
	})
	if err != nil {
		t.Fatalf("expected success, got %v", err)
	}

	if entity.Version != "2.0.0-beta.3" {
		t.Fatalf("expected updated version, got %q", entity.Version)
	}

	if entity.Channel != "beta" {
		t.Fatalf("expected normalized channel, got %q", entity.Channel)
	}

	if entity.FileName != "nice-mobile-2.0.0-beta.3.apk" {
		t.Fatalf("expected trimmed file name, got %q", entity.FileName)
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
