# Despliegue: Vercel (CRM) + Railway (prospección)

Arquitectura objetivo:

| Pieza | Dónde | Rol |
|--------|--------|-----|
| CRM UI + APIs + Workflow | **Vercel** | Revisar leads, registrar calls, UI |
| Postgres | **Neon** | Misma DB para Vercel y Railway |
| Discovery + scrape + qualify | **Railway Cron** | Playwright/Chromium y jobs largos |

```
Railway cron (lun–vie)
  → discovery:run (Brave → probe → leads queued)
  → leads:process (scrape → qualify → awaiting_review)
Tú
  → /review → Aprobar
  → /calls
```

Playwright no es fiable en serverless de Vercel; por eso la prospección vive en Railway.

---

## 0. Cuentas y secretos

- [Vercel](https://vercel.com) — proyecto Next.js
- [Neon](https://neon.tech) — Postgres (`DATABASE_URL` pooled + `DIRECT_URL` direct)
- [Railway](https://railway.com) — service tipo Cron
- [Brave Search API](https://brave.com/search/api/)
- [DeepSeek](https://platform.deepseek.com/api_keys)

Variables compartidas (Vercel Production **y** Railway):

```
DATABASE_URL=
DIRECT_URL=
BRAVE_SEARCH_API_KEY=
DEEPSEEK_API_KEY=
AI_MODEL=deepseek-v4-flash
SCRAPER_MAX_PAGES=6
SCRAPER_TIMEOUT_MS=30000
SCRAPER_MAX_CHARS_PER_PAGE=12000
SCRAPER_DELAY_MS=500
```

Opcional en Railway (defaults del worker):

```
PROSPECT_MAX_QUERIES=16
PROSPECT_COUNT=10
PROSPECT_MAX_PROMOTE=15
PROSPECT_PROCESS_LIMIT=20
```

---

## 1. Neon + migraciones

Desde tu máquina (`.env` apuntando a **prod**):

```bash
npx prisma migrate deploy
# opcional:
npm run db:seed
```

Vercel y Railway deben usar la **misma** Neon DB.

---

## 2. CRM en Vercel

1. Conectá el repo GitHub → Import en Vercel.
2. Framework: Next.js.
3. Build Command:

```bash
npx prisma generate && next build
```

4. Pegá las env vars en **Settings → Environment Variables** (Production).
5. Deploy a Production.
6. Smoke: `https://tu-app.vercel.app` → `/`, `/leads`, `/review`, `/calls`.

**Nota:** “Correr discovery” / scrape desde la UI en Vercel puede fallar o timeout (sin Chromium). Usá Railway para la prospección diaria; Vercel para revisión y llamadas.

---

## 3. Worker de prospección en Railway

### 3.1 Qué corre

El entrypoint es `npm run prospect:worker` → `scripts/railway-prospect.ts`:

1. Discovery (Brave + contact probe + promote a `queued`, **sin** Workflow `start`)
2. Process queued (`scrape → qualify` → `awaiting_review`)
3. `prisma.$disconnect()` y `process.exit` — **obligatorio** para que el Cron de Railway no se quede colgado y salte la siguiente corrida

### 3.2 Crear el service / ejecutar ya

1. Nuevo **Project** en Railway (o el mismo si preferís).
2. **Add Service** → Deploy from GitHub → este repo.
3. Settings del service (o vía `railway.json`):
   - **Builder:** Dockerfile  
   - **Dockerfile path:** `Dockerfile.worker`  
   - **Start Command:** `npm run prospect:worker`  
   - **Restart policy:** Never  
4. Variables → las mismas de la sección 0.
5. Deploy.

**Ejecutar ahora (sin esperar al cron):** `railway.json` tiene `"cronSchedule": null`. Eso anula el cron del dashboard: **cada deploy corre el worker una vez y termina**. Hacé push + Redeploy.

**Horario diario automático (después del primer smoke):** en `railway.json` cambiá a:

```json
"cronSchedule": "0 13 * * 1-5"
```

→ 13:00 UTC = **08:00 Colombia**, lunes a viernes. Push de nuevo.

Atajo en el dashboard (sin tocar código): Settings → **Cron Schedule** → borrá el valor → **Deploy**.

Si ves `tsx: not found` en logs: el worker necesita `tsx` instalado. `Dockerfile.worker` usa `npm ci --include=dev` y `tsx`/`dotenv` están en `dependencies`. Redeployá tras pull de esos cambios.

Documentación Cron: [docs.railway.com/cron-jobs](https://docs.railway.com/cron-jobs).

### 3.3 Primera corrida / prueba

En Railway → service → **Deployments** → Trigger deploy, o ejecutá el start command una vez y revisá logs.

Deberías ver:

- batch de discovery persistido
- N leads procesados (o “nada que procesar” si no hay `queued`)
- proceso que **termina** (exit 0)

En el CRM: leads nuevos en `/review`.

### 3.4 Ajustar volumen (~100 contactables/semana)

Subí en Railway:

| Variable | Efecto |
|----------|--------|
| `PROSPECT_MAX_PROMOTE` | Más candidatos promovidos por día |
| `PROSPECT_PROCESS_LIMIT` | Más scrapes/qualifies por corrida |
| Cron 2×/día | p.ej. `0 13,20 * * 1-5` |

Cuidá cuotas Brave + DeepSeek y tiempo de scrape (Playwright).

### 3.5 Si el cron “salta” ejecuciones

Causa habitual: el proceso **no sale** (conexiones Prisma abiertas, promise colgada). El worker ya desconecta Prisma; si falla a mitad, revisá logs y timeouts del scrape.

Railway **no mata** deployments colgados automáticamente: si una corrida sigue viva a la hora del siguiente cron, **omite** la nueva.

---

## 4. Rutina humana (diaria)

1. **`/review`** — Aprobar ICP / Descartar basura  
2. **`/calls`** — Llamar y etiquetar outcomes  
3. Requalify puntual (local):

```bash
npx tsx scripts/requalify-domain.ts ejemplo.com
```

Sin revisión humana, no entran a cola de llamadas (`ready` + teléfono + ICP).

---

## 5. Checklist “automático”

- [ ] Neon con `migrate deploy`
- [ ] Vercel Production up (UI)
- [ ] Mismas env en Vercel y Railway
- [ ] Railway service con `Dockerfile.worker` + Cron Schedule
- [ ] Una corrida manual con exit limpio en logs
- [ ] Leads aparecen en `awaiting_review` / `/review`
- [ ] Tras aprobar → visibles en `/calls`
- [ ] Cron weekday activo

---

## 6. Comandos locales (mismo flujo que Railway)

```bash
npm run prospect:worker
# o por piezas:
npm run discovery:run
npm run leads:process -- --limit=20 --source=discovery
```

---

## 7. Más adelante (opcional)

- Auth en el CRM (Clerk / etc.) antes de exponer prod públicamente
- Browser remoto + cron en Vercel (un solo proveedor) — requiere cambiar `lib/scraping/browser.ts`
- Alertas (Slack/email) si el worker Railway falla
