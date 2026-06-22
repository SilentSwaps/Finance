# Finance App

Persoonlijke finance-applicatie: maandelijkse inkomsten/uitgaven per categorie,
rekeningen, overboekingen, terugkerende transacties, budgetten, inzichten en een
vooruitzicht op saldo's/spaargeld.

**Documentatie:** [`docs/SPEC.md`](docs/SPEC.md) (specificatie) ·
[`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) (volledig datamodel).

## Stack

| Laag | Keuze |
|------|-------|
| Frontend | SvelteKit + TypeScript (adapter-node) |
| Backend | NestJS + TypeScript, **TypeORM** (migraties) |
| Database | PostgreSQL 16 |
| Auth | JWT, single-user login via env |
| Containerisatie | Dockerfile per service + één `docker-compose.yml` |

## Starten

### Vereisten
- **Docker Desktop** (of Docker Engine + Compose v2). Check: `docker compose version`.
- Verder niets — Node/Postgres draaien in de containers.

### Stappen

```bash
# 1. Kopieer de config (eenmalig). Defaults werken meteen.
cp .env.example .env

# 2. Bouw en start db + backend + frontend.
docker compose up --build
```

De eerste keer duurt het bouwen ~1–2 min. Klaar zodra je in de logs
`Nest application successfully started` ziet.

### Openen
| Wat | URL |
|-----|-----|
| **App (frontend)** | http://localhost:5173 |
| API-docs (Swagger) | http://localhost:3000/api/docs |
| Postgres (host) | `localhost:5433` → container 5432 |

**Inloggen:** gebruiker `admin`, wachtwoord `finance` (instelbaar in `.env`).

### Stoppen & resetten
```bash
# stoppen (data blijft bewaard in het pgdata-volume)
docker compose down

# stoppen én alle data wissen (verse database bij volgende start)
docker compose down -v

# herstarten na codewijziging (herbouwt images)
docker compose up --build -d
```

### Veelvoorkomend
- **`port is already allocated`** — er draait al iets op die poort. Pas in `.env`
  aan: `DB_PORT`, `BACKEND_PORT` of `FRONTEND_PORT`, en start opnieuw.
- **Backend herstart in een loop** — wacht tot `db` healthy is; de backend wacht
  daar automatisch op (`depends_on: condition: service_healthy`).
- **Schema/migratie wijzigt niet** — bij entity-wijzigingen een nieuwe migratie
  genereren (zie [Database & migraties](#database--migraties)); `down -v` geeft een verse db.

## Functionaliteit

- **Dashboard** — totaal saldo, saldo per rekening, maand-netto, forecast met instelbare horizon/lookback.
- **Transacties** — income/expense/transfer toevoegen, **bewerken**, verwijderen, met filters (datum/type/rekening/categorie).
- **Terugkerend** — maandelijkse sjablonen; genereren automatisch bij opstart en via knop.
- **Importeren** — bankafschrift (SNS-CSV) uploaden: preview met groepering per tegenpartij,
  categorie per groep (incl. inline aanmaken), dedup-markering en tweerichtings-reconciliatie.
- **Categorieën** — CRUD + totaal per maand.
- **Budgetten** — maandbudget per categorie met besteed-vs-budget en waarschuwing bij overschrijding.
- **Inzichten** — netto per maand, top-uitgavencategorieën en een categorie×maand-matrix.

## Structuur

```
Finance/
├── docker-compose.yml      # spint db + backend + frontend op (leest ./.env)
├── .env.example
├── docs/SPEC.md
├── backend/                # NestJS + TypeORM
│   ├── Dockerfile
│   └── src/{auth,accounts,categories,transactions,recurring,budgets,reports,common,migrations}
└── frontend/               # SvelteKit + TypeScript
    ├── Dockerfile
    └── src/{routes,lib}
```

De frontend proxyt `/api/*` server-side door naar de backend (zie
`frontend/src/hooks.server.ts`), één origin, geen CORS. De `Authorization`-header
(JWT) wordt meegestuurd.

## Domeinmodel

Eén grootboek (`transactions`) met een `type` (`INCOME` | `EXPENSE` | `TRANSFER`).
Het saldo van een rekening = beginsaldo + som van transactieregels. Bedragen worden
opgeslagen als **integer in centen**; de frontend toont/parset euro's.

## Database & migraties

Het schema wordt beheerd met **TypeORM-migraties** (`synchronize` staat uit).
Migraties draaien automatisch bij het opstarten van de backend (`migrationsRun`).

```bash
cd backend
export DATABASE_URL=postgres://finance:finance@localhost:5433/finance
npm run migration:generate -- src/migrations/<Naam>   # na entity-wijzigingen
npm run migration:run
npm run migration:revert
```

## Tests

```bash
cd backend && npm test     # unit tests (validatie, forecast, recurring-schedule)
```

## Lokaal ontwikkelen (zonder Docker)

```bash
# backend (DB draait in Docker op 5433)
cd backend && npm install && cp .env.example .env && npm run start:dev

# frontend (proxyt /api naar localhost:3000)
cd frontend && npm install && npm run dev
```

## Aandachtspunten / vervolg

- Auth is **single-user** (één set credentials in `.env`); data is niet per gebruiker gescheiden.
  Voor multi-user moet `userId` aan de entiteiten worden toegevoegd.
- Terugkerende transacties worden gegenereerd bij opstart en via de knop; er is (nog) geen cron-scheduler.
- Verdere ideeën staan in `docs/SPEC.md` §12 (beleggingen, bankimport).
