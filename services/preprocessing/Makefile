# services/preprocessing/Makefile

.PHONY: help build up bup re inspect logs shell

DC=docker compose

help:
	@echo ""
	@echo "Preprocessing commands:"
	@echo "  make build    Build preprocessing image"
	@echo "  make up       Run preprocessing pipeline"
	@echo "  make bup      Build + run preprocessing"
	@echo "  make inspect  Inspect compact parquet layer"
	@echo "  make logs     Show preprocessing logs"
	@echo "  make shell    Open shell inside preprocessing container"
	@echo ""

build:
	cd ../.. && $(DC) build preprocess

up:
	cd ../.. && $(DC) run --rm preprocess

bup:
	cd ../.. && $(DC) build preprocess
	cd ../.. && $(DC) run --rm preprocess

re:
	cd ../.. && $(DC) build preprocess
	cd ../.. && $(DC) run --rm preprocess

inspect:
	cd ../.. && $(DC) run --rm preprocess python scripts/inspect_compact_layer.py

logs:
	cd ../.. && $(DC) logs -f preprocess

shell:
	cd ../.. && $(DC) run --rm preprocess bash
