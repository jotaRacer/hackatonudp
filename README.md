# Aprende Jugando 🚀

Plataforma de aprendizaje por juegos para estudiantes de 7 a 9 años con TDAH.
El profesor sube su material (Lenguaje o Matemáticas), la IA genera una ruta de módulos
y juegos HTML/JS, y el alumno aprende jugando en un mapa de aventura.

## Stack

| Capa | Tecnología |
|---|---|
| Monorepo | pnpm workspaces (`apps/web`, `apps/api`, `packages/shared`) |
| Front | React 19 + Vite + TypeScript, Tailwind v4, React Router, TanStack Query |
| Back | NestJS 11 (sirve también el build del front) |
| BD | Supabase Postgres vía Prisma |
| IA | Anthropic SDK (`claude-opus-5-5`), salidas estructuradas con Zod |
| Juegos | HTML autocontenido en `<iframe sandbox="allow-scripts">` + contrato `postMessage` |

## Puesta en marcha

```bash
corepack enable           # usa el pnpm fijado en package.json
pnpm install
cp apps/api/.env.example apps/api/.env   # completa ANTHROPIC_API_KEY y [PASSWORD]
pnpm --filter @hackaton/shared build
pnpm dev                  # web en :5173 (proxy /api → :3000), api en :3000
```

`[PASSWORD]` es la contraseña de la BD: Supabase → Project Settings → Database.
Copia las URLs exactas desde el botón **Connect → ORMs → Prisma** del panel.

## Producción (un solo servicio)

```bash
pnpm build      # shared → web → api
pnpm start      # Nest en $PORT sirve /api y el front
```

## Flujo

1. **Profesor** crea un curso → sube PDF/DOCX/TXT → la IA genera el roadmap (`POST /api/courses/:id/document`).
2. Revisa la ruta y **publica**: se genera un juego HTML por lección en segundo plano (`POST /api/courses/:id/publish`).
3. **Alumno** entra con el código de 6 letras → mapa de aventura → juega.
4. Cada juego emite `game:complete` por `postMessage` → se guarda el progreso.

Si un juego generado no cumple el contrato, se marca `FALLBACK` y el front usa la plantilla
de alternativas (`apps/web/src/game-runtime/templates.ts`) con el mismo contenido.

## Contrato de los juegos

```js
parent.postMessage({ type: "game:ready" }, "*")
parent.postMessage({ type: "game:event", name: "correct" | "wrong" }, "*")
parent.postMessage({ type: "game:complete", score /*0-100*/, mistakes, timeMs }, "*")
```

## Base de datos

El esquema está en `apps/api/prisma/schema.prisma`. La migración inicial (`0_init`) ya está
aplicada en Supabase. Para cambios: editar el esquema y `pnpm db:migrate`.
Las tablas tienen RLS activo sin políticas: solo se accede vía Prisma, nunca desde el front.
