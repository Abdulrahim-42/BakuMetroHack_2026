# services/frontend/Makefile

.PHONY: help build up bup down re logs

DC=docker compose

help:
	@echo ""
	@echo "Frontend commands:"
	@echo "  make build  Build frontend image"
	@echo "  make up     Start frontend (dev server)"
	@echo "  make bup    Build + start frontend"
	@echo "  make down   Stop frontend"
	@echo "  make logs   Show frontend logs"
	@echo ""

build:
	cd ../.. && $(DC) build frontend

up:
	cd ../.. && $(DC) up frontend

bup:
	cd ../.. && $(DC) build frontend && $(DC) up frontend

down:
	cd ../.. && $(DC) stop frontend

re:
	cd ../.. && $(DC) stop frontend
	cd ../.. && $(DC) build frontend
	cd ../.. && $(DC) up frontend

logs:
	cd ../.. && $(DC) logs -f frontend
