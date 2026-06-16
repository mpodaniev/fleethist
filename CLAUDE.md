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
| Auth | Supabase Auth (email/пароль) |
| Деплой | Vercel |

## Architecture

```
[Браузер] → [Next.js: React компоненти + API routes] → [Supabase / PostgreSQL]
```

API routes живуть у `src/app/api/` — саме тут вся бізнес-логіка (валідація, запити до БД).
React компоненти у `src/app/` — тільки UI, звертаються до API routes.

## Data Model

```sql
vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  name text NOT NULL,
  type text NOT NULL   -- 'bike' | 'car' | 'other'
)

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
