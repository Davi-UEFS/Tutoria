# Define o shell padrão para garantir compatibilidade
SHELL := /bin/bash

.PHONY: test build build-fast run run-dev resetdb help

# Alvo padrão executado ao digitar apenas 'make'
.DEFAULT_GOAL := help

## test: Executa todos os testes unitários e de integração
test:
	./mvnw test

## build: Limpa o projeto e compila gerando o artefato (executa os testes)
build:
	./mvnw clean install

## build-fast: Compila o projeto rapidamente pulando todos os testes
build-fast:
	./mvnw clean install -DskipTests -DskipITs

## run: Inicializa a aplicação Spring Boot injetando as variáveis do arquivo *.env
run:
	@if [ -f *.env ]; then \
		echo "Carregando variáveis de *.env..."; \
		export $$(grep -v '^#' *.env | xargs); \
		./mvnw spring-boot:run; \
	else \
		echo "Aviso: Arquivo *.env não encontrado. Executando normalmente..."; \
		./mvnw spring-boot:run; \
	fi

## run-dev: Inicializa a aplicação Spring Boot usando o perfil dev.
run-dev:
	@if [ -f *.env ]; then \
		echo "Carregando variáveis de *.env..."; \
		export $$(grep -v '^#' *.env | xargs); \
		./mvnw spring-boot:run -Dspring-boot.run.profiles=dev; \
	else \
		echo "Aviso: Arquivo *.env não encontrado. Executando normalmente..."; \
		./mvnw spring-boot:run -Dspring-boot.run.profiles=dev; \
	fi


## resetdb: Para/remove containers que usam o volume 'backend_postgres_data' e deleta o volume
resetdb:
	@echo "Buscando containers que utilizam o volume 'backend_postgres_data'..."
	@CONTAINERS=$$(docker ps -a -q --filter volume=backend_postgres_data); \
	if [ -not -z "$$CONTAINERS" ]; then \
		echo "Parando e removendo containers: $$CONTAINERS"; \
		docker rm -f $$CONTAINERS; \
	else \
		echo "Nenhum container ativo utilizando o volume."; \
	fi
	@echo "Removendo o volume backend_postgres_data..."
	@docker volume rm backend_postgres_data || echo "Volume não encontrado ou já removido."

## help: Mostra os comandos disponíveis no Makefile
help:
	@echo "Comandos disponíveis:"
	@sed -n 's/^##//p' $(MAKEFILE_LIST) | column -t -s ':' |  sed -e 's/^/ /'
