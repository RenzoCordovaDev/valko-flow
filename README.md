# Valko Flow

Control de flujo de tareas por proyecto. Next.js (App Router) + Supabase + Vercel, con el sistema de diseño **Graphite & Indigo**.

## Stack

- Next.js 16 (App Router, TypeScript, Turbopack)
- Tailwind CSS v4 + shadcn/ui (tokens de Graphite & Indigo)
- Supabase (Postgres, Auth, Row Level Security)
- Vercel (hosting, free tier)

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # completa las variables de Supabase
npm run dev
```

Variables de entorno (`.env.local`):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Se obtienen desde el dashboard de Supabase del proyecto (Project Settings → API).

## Esquema de base de datos

Las migraciones viven en `supabase/migrations/`. Definen:

- Tablas `profiles`, `projects`, `tasks`, `task_links`, `task_history`.
- Enums `task_status`, `task_priority`, `task_criticality`.
- Trigger que crea un `profile` automáticamente al registrarse un usuario.
- Triggers que registran en `task_history` cada cambio relevante de una tarea.
- Row Level Security: en v1 cualquier usuario autenticado puede leer/escribir proyectos y tareas (sin roles granulares todavía).

## Scripts

- `npm run dev` — servidor de desarrollo (Turbopack).
- `npm run build` — build de producción.
- `npm run lint` — ESLint.

## Despliegue

Conectado a Vercel vía GitHub: cada push a una rama abre un preview deployment; los merges a `main` despliegan a producción.
