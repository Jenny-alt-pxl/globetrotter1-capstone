# Database Schema — GlobeTrotter Yaoundé (Phase 1: JSON file storage)

Phase 1 has no real database engine — `database/data/db.json` is one JSON
file with three collections (`users`, `markets`, `itineraries`), the way the
course spec requires for Phase 1. This document is the schema reference for
that file: what Phase 2 will turn into real tables/collections once we move
to a proper database.

## `users[]`

| Field                | Type       | Notes |
|-----------------------|------------|-------|
| `id`                  | string (UUID) | primary key |
| `name`                | string     | |
| `email`               | string     | unique, case-insensitive |
| `passwordHash`        | string     | bcrypt hash, never returned by the API |
| `preferences`         | string[]   | tags used by the recommendation engine, e.g. `"bakery"`, `"budget_friendly"` |
| `visited_market_ids`  | string[]   | ids of markets the user has planned/visited, feeds back into scoring |
| `created_at`          | string (ISO date) | |

## `markets[]`

| Field              | Type     | Notes |
|--------------------|----------|-------|
| `id`               | string   | primary key, e.g. `mkt-001` |
| `slug`             | string   | matches the folder name under `frontend/images/<slug>/` |
| `name`             | string   | |
| `type`             | string   | `open_air_market` \| `supermarket` \| `supermarket_bakery` \| `restaurant` \| `street_food` \| `cafe` \| `grocery_store` |
| `neighborhood`     | string   | |
| `address`          | string   | |
| `description`      | string   | |
| `tags`             | string[] | matched against `users[].preferences` |
| `price_range`      | string   | `low` \| `medium` \| `medium_high` |
| `rating`           | number   | 0-5 |
| `review_count`     | number   | |
| `opening_hours`    | string   | |
| `busiest_day`      | string   | |
| `payment_methods`  | string[] | |
| `latitude`         | number   | |
| `longitude`        | number   | |
| `popularity_score` | number   | 0-100, used as a cold-start signal |

## `itineraries[]`

| Field          | Type     | Notes |
|----------------|----------|-------|
| `id`           | string (UUID) | primary key |
| `user_id`      | string   | foreign key → `users[].id` |
| `title`        | string   | |
| `market_ids`   | string[] | foreign keys → `markets[].id` |
| `planned_date` | string \| null | |
| `notes`        | string   | |
| `created_at`   | string (ISO date) | |

## Files in this folder

- `data/db.json` — the **live** file the backend reads and writes at runtime.
- `seeds/seed.json` — a frozen copy of the original seed data. To reset the
  live database to its starting state:
  ```bash
  cp database/seeds/seed.json database/data/db.json
  ```
- `schema/schema.md` — this document.