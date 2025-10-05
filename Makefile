# Task Management App - Makefile

.PHONY: help dev build test clean db-setup db-push db-seed db-studio db-reset logs

# デフォルトターゲット
help:
	@echo "Available commands:"
	@echo "  dev          - Start development environment"
	@echo "  build        - Build the application"
	@echo "  test         - Run tests"
	@echo "  clean        - Clean up containers and volumes"
	@echo "  db-setup     - Setup database (push schema + seed)"
	@echo "  db-push      - Push schema to database"
	@echo "  db-seed      - Seed database with sample data"
	@echo "  db-studio    - Open Prisma Studio"
	@echo "  db-reset     - Reset database (push + seed)"
	@echo "  logs         - Show container logs"

# 開発環境の起動
dev:
	docker compose up -d
	@echo "Development environment started!"
	@echo "Frontend: http://localhost:5173"
	@echo "API: http://localhost:3001"
	@echo "Prisma Studio: http://localhost:5555"

# アプリケーションのビルド
build:
	docker compose build

# テストの実行
test:
	docker compose exec web npm test

# クリーンアップ
clean:
	docker compose down -v
	docker system prune -f

# データベースセットアップ
db-setup: db-push db-seed
	@echo "Database setup completed!"

# スキーマをデータベースにプッシュ
db-push:
	docker compose exec api npx prisma db push

# データベースにシードデータを投入
db-seed:
	docker compose exec api npx prisma db seed

# Prisma Studioを開く
db-studio:
	docker compose exec api npx prisma studio --hostname 0.0.0.0 --port 5555

# データベースリセット
db-reset: db-push db-seed
	@echo "Database reset completed!"

# ログの表示
logs:
	docker compose logs -f
