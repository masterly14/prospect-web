# Real State Pilot CRM

MVP del pipeline de agentes para prospección de property managers (ICP).

## Flujo

1. Scrape (Playwright) de URLs semilla
2. Calificación ICP (AI SDK + DeepSeek API directa, salida estructurada)
3. Revisión humana obligatoria (Workflow DevKit hook)
4. Enriquecimiento básico desde el propio sitio
5. Persistencia en Neon Postgres vía Prisma 6

Semillas iniciales: `spothostrental.com` y `cozyapartments.com.co` (ver `docs/SYSTEM.md`).

## Despliegue (prod)

- **CRM:** Vercel  
- **Prospección automática:** Railway Cron (Playwright)  
- Guía completa: [`docs/DEPLOY.md`](docs/DEPLOY.md)

## Setup local

1. Copia `.env.example` a `.env` y completa:
   - `DATABASE_URL` (Neon pooled)
   - `DIRECT_URL` (Neon direct)
   - `DEEPSEEK_API_KEY` ([platform.deepseek.com/api_keys](https://platform.deepseek.com/api_keys))
   - `AI_MODEL` (opcional, default `deepseek-v4-flash`)

2. Instala dependencias y genera el cliente Prisma:

```bash
npm install
npx prisma generate
npx playwright install chromium
```

3. Aplica migraciones y semillas:

```bash
npx prisma migrate deploy
npm run db:seed
```

4. Arranca:

```bash
npm run dev
```

Abre `http://localhost:3000`, inicia el pipeline por lead y aprueba/descarta en revisión humana.

## Scripts útiles

| Script | Descripción |
|---|---|
| `npm run db:generate` | `prisma generate` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:seed` | Sembrar las 2 URLs |
| `npm test` | Pruebas unitarias |
| `npm run typecheck` | TypeScript |
| `npm run prospect:worker` | Job Railway: discovery + process (sale limpio) |
| `npm run discovery:test:qualify` | Scrape + calificación ICP (Cozy vs Amobladosenmedellin) |

## CRM UI

Con shadcn: Dashboard (`/`), **Llamar** (`/calls`), Leads (`/leads`), Revisión (`/review`), detalle (`/leads/[id]`).

Cold call: en `/calls` etiquetas outcomes (`meeting_set`, `no_answer`, etc.). Discovery diario:

```bash
npm run discovery:run
# solo búsqueda + DB, sin promover:
npx tsx scripts/run-discovery.ts --search-only
# solo con teléfono (más estricto):
npx tsx scripts/run-discovery.ts --require-phone --maxPromote=10
```

Modelos IA (DeepSeek API directa): por defecto `deepseek-v4-flash`. Para casos ambiguos, `AI_MODEL=deepseek-v4-pro`.

Scrape live opcional:

```bash
$env:RUN_LIVE_SCRAPE="1"; npx vitest run lib/scraping/scrape-site.live.test.ts
```
