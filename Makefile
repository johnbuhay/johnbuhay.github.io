.DEFAULT_GOAL := help
PORT ?= 4321

# Reinstalls only when the lock file changes.
node_modules: package-lock.json
	npm ci --ignore-scripts
	@touch $@

## preview: build the site and serve it as published (PORT=4321)
preview: node_modules
	npm run build
	npm run preview -- --port $(PORT) --open /claude/
.PHONY: preview

## dev: serve with live reload while editing (PORT=4321)
dev: node_modules
	npm run dev -- --port $(PORT) --open /claude/
.PHONY: dev

## help: list targets
help:
	@grep -E '^## ' $(MAKEFILE_LIST) | sed 's/^## /  /'
.PHONY: help
