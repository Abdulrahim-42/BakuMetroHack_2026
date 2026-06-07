# Makefile

DC = docker compose

.PHONY: help build bup up down clean fclean re re_back re_front re_preproc back_logs front_logs ps

help:
	@echo ""
	@echo "  make build       Build all images"
	@echo "  make bup         Build + start backend and frontend"
	@echo "  make up          Start backend and frontend"
	@echo "  make down        Stop all services"
	@echo "  make re          Restart everything (down + build + up)"
	@echo "  make re_back     Restart backend only"
	@echo "  make re_front    Restart frontend only"
	@echo "  make re_preproc  Rebuild and run preprocessing"
	@echo "  make clean       Remove all __pycache__ directories"
	@echo "  make fclean      clean + wipe data/compact/"
	@echo "  make back_logs   Stream backend logs"
	@echo "  make front_logs  Stream frontend logs"
	@echo "  make ps          Show running containers"
	@echo ""

build:
	$(MAKE) -C services/preprocessing build
	$(MAKE) -C services/backend build
	$(MAKE) -C services/frontend build

up:
	$(MAKE) -C services/backend up
	$(MAKE) -C services/frontend up

bup: build up

down:
	$(DC) down

clean:
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null; true

fclean: clean
	rm -rf data/compact/*

re: down build up

re_back:
	$(MAKE) -C services/backend re

re_front:
	$(MAKE) -C services/frontend re

re_preproc:
	$(MAKE) -C services/preprocessing re

back_logs:
	$(MAKE) -C services/backend logs

front_logs:
	$(MAKE) -C services/frontend logs

ps:
	$(DC) ps
