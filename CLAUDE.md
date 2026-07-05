# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

`fleethist` — веб-застосунок для ведення історії обслуговування транспортних засобів (велосипед, авто та інші).

Користувач може:
- додавати транспортні засоби
- записувати події обслуговування (заміна колеса, мастило ланцюга, тощо) з датою та пробігом
- переглядати хронологію подій по кожному ТЗ

## Stack

| Рівень | Технологія |
|--------|-----------|
| Фреймворк | Next.js 14 (App Router) + TypeScript |
| UI | Mantine v7 |
| База даних | PostgreSQL через Supabase |
| Auth | Supabase Auth (Google OAuth) |
| Деплой | Vercel |
| Прод | https://fleethist.vercel.app |

## Architecture

```
[Браузер] → [Next.js: React компоненти + API routes] → [Supabase / PostgreSQL]
```

API routes живуть у `src/app/api/` — саме тут вся бізнес-логіка (валідація, запити до БД).
React компоненти у `src/app/` — тільки UI, звертаються до API routes.

## Architecture Decisions (ADR)

Feature-scoped decisions live in `docs/features/<slug>/adr/`. Cross-cutting, repo-wide
decisions (not tied to one feature) live in `docs/adr/` with their own `NNNN` numbering.
Both follow the MADR format. ADRs are immutable — supersede with a new record instead of
editing. See `docs/adr/0001-keep-monolithic-nextjs-defer-backend-extraction.md` for the
current stance on staying a monolithic Next.js app.

## Data Model

```sql
vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  name text NOT NULL,                    -- app-validated: trimmed, non-empty, ≤100
  type text NOT NULL,                    -- recognized set, validated in app logic (no DB enum):
                                         -- 'car' | 'motorcycle' | 'bicycle' | 'scooter' | 'atv' | 'boat' | 'other'
  notes text,                            -- optional, ≤2000
  created_at timestamptz NOT NULL DEFAULT now()  -- drives "most recently added first"
)
-- RLS: enabled; four per-command policies scope every row to user_id = auth.uid() (ADR-0002).
-- Recency index idx_vehicles_user_created (user_id, created_at DESC).

events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid REFERENCES vehicles ON DELETE CASCADE,
  date date NOT NULL,
  mileage integer,
  category text NOT NULL,  -- 'maintenance' | 'repair' | 'upgrade'
  title text NOT NULL,
  notes text
)
```

## Commands

```bash
npm run dev      # локальний сервер на localhost:3000
npm run build    # продакшн збірка
npm run lint     # перевірка коду
```
