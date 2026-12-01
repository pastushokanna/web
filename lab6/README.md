# URL Shortener API

Сервіс скорочення посилань на базі Node.js, Express та PostgreSQL із підтримкою кастомних псевдонімів, лічильника переходів, 302-редиректу та інтерактивної документації Swagger UI.

## Технологічний стек

- **Runtime / Framework:** Node.js, Express
- **База даних:** PostgreSQL, `pg-promise`
- **Документація API:** OpenAPI (`openapi.yaml`), `swagger-ui-express`
- **Контейнеризація:** Docker, Docker Compose

## Структура проєкту

```text
lab6/
├── src/
│   ├── server.js          # Точка входу, middleware, маршрути та Swagger UI
│   ├── db.js              # Підключення до PostgreSQL через pg-promise
│   └── shortenerUtils.js  # Валідація URL / псевдонімів та генерація коротких кодів
├── openapi.yaml           # Специфікація API у форматі OpenAPI
├── Dockerfile             # Збірка образу застосунку
├── docker-compose.yml     # Конфігурація сервісів API та PostgreSQL
├── .env.sample            # Приклад змінних середовища
└── README.md

## Документація та основні маршрути

- **Swagger UI:** `http://localhost:8080/api-docs`
- **Перевірка стану (`GET /health`)** — перевірка працездатності сервісу
- **Створення короткого посилання (`POST /api/links`)** — приймає `url` та опціональний `alias`
- **Отримання списку посилань (`GET /api/links`)** — повертає збережені посилання та статистику переходів
- **Отримання деталей посилання (`GET /api/links/{code}`)** — повертає інформацію про конкретний короткий код
- **Оновлення цільової адреси (`PATCH /api/links/{code}`)** — оновлює `url` для існуючого коду
- **Видалення посилання (`DELETE /api/links/{code}`)** — видаляє коротке посилання
- **Перехід за коротким кодом (`GET /{code}`)** — збільшує лічильник `clicks` і виконує 302-редирект на цільову адресу