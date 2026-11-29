.DEFAULT_GOAL := help

.PHONY: help setup dev build test lint check migrate up down logs restart docker-build clean

help: ## Show available commands
	@awk 'BEGIN {FS = ":.*## "; printf "Grand Sumo Selection\n\nUsage:\n  make <command>\n\nCommands:\n"} /^[a-zA-Z_-]+:.*## / {printf "  %-14s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

setup: ## Install local frontend dependencies
	npm install

dev: ## Run the API and Vite development servers
	npm run dev

build: ## Create a production frontend build
	npm run build

test: ## Run the domain test suite
	npm run test

lint: ## Check JavaScript and JSX style
	npm run lint

check: ## Run lint, tests, and a production build
	npm run check

migrate: ## Create or update the local SQLite database
	npm run migrate

up: ## Build and start the Docker app on APP_PORT (default 8080)
	docker compose up --build -d

down: ## Stop the Docker app
	docker compose down

logs: ## Follow Docker app logs
	docker compose logs -f app

restart: down up ## Rebuild and restart the Docker app

docker-build: ## Build the production Docker image
	docker compose build

clean: ## Remove generated frontend output
	rm -rf dist coverage
