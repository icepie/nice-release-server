GO_CACHE := /tmp/go-cache
GO_MOD_CACHE := /tmp/go-mod-cache

.PHONY: api
api:
	GOCACHE=$(GO_CACHE) GOMODCACHE=$(GO_MOD_CACHE) go run ./cmd/server

.PHONY: air
air:
	air -c .air.toml

.PHONY: test
test:
	GOCACHE=$(GO_CACHE) GOMODCACHE=$(GO_MOD_CACHE) go test ./...

.PHONY: web-dev
web-dev:
	cd web && npm run dev

.PHONY: web-build
web-build:
	cd web && npm run build
