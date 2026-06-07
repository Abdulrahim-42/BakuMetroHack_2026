# services/backend/Makefile

.PHONY: help build up bup down re logs shell

DC=docker compose

help:
	@echo ""
	@echo "Backend commands:"
	@echo "  make build  Build backend image"
	@echo "  make up     Start backend"
	@echo "  make bup    Build + start backend"
	@echo "  make down   Stop backend"
	@echo "  make logs   Show backend logs"
	@echo "  make shell  Open shell inside backend container"
	@echo ""

build:
	cd ../.. && $(DC) build backend

up:
	cd ../.. && $(DC) up backend

bup:
	cd ../.. && $(DC) build backend
	cd ../.. && $(DC) up backend

down:
	cd ../.. && $(DC) stop backend

logs:
	cd ../.. && $(DC) logs -f backend

re:
	cd ../.. && $(DC) stop backend
	cd ../.. && $(DC) build backend
	cd ../.. && $(DC) up backend

shell:
	cd ../.. && $(DC) run --rm backend bash
