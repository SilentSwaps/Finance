# Finance App — Specificatie

> **Status:** Draft v0.1 · **Datum:** 2026-06-22 · **Eigenaar:** Leroy
> **Formaat:** Open Markdown-spec (om te zetten naar OpenAPI/OpenSpec waar nodig)

Een persoonlijke finance-applicatie waarmee de gebruiker maandelijkse inkomsten en
uitgaven per categorie bijhoudt, rekeningen beheert, geld tussen rekeningen
verschuift, en een vooruitzicht op spaargeld en saldo's krijgt.

---

## 1. Doel & scope

### In scope (v1)
- Maandelijkse **inkomsten** invoeren.
- **Uitgaven** invoeren, gekoppeld aan een **categorie**.
- **Categorieën** beheren (aanmaken, bewerken, archiveren) en per categorie overzichten zien.
- **Rekeningen** aanmaken (bijv. betaalrekening, spaarrekening).
- **Geld overboeken** tussen rekeningen (puur als data — geen koppeling met een echte bank).
- **Overzichten**: per categorie, per maand, en een **vooruitzicht** (forecast) van spaargeld + saldo's.

### Out of scope (later)
- Diepere **inzichten** in uitgaven, investeringen, trends, budgetten.
- Bankkoppelingen (PSD2/open banking), import van afschriften.
- Multi-user / authenticatie op meerdere accounts (v1 = single user).
- Mobiele app.

> Inzichten/investeringen worden bewust nu niet uitgewerkt, maar het datamodel
> (een grootboek) is zo gekozen dat ze er later op gebouwd kunnen worden.

---

## 2. Tech stack

| Laag | Keuze |
|------|-------|
| Frontend | React 18 + TypeScript, **Vite**, **Material UI (MUI v5)** |
| State / data fetching | TanStack Query (server-state) + lichte context voor UI-state |
| Backend | **NestJS** + TypeScript |
| Database | **PostgreSQL** |
| ORM | TypeORM of Prisma (zie §8 — voorstel: Prisma) |
| Validatie | class-validator / DTO's (NestJS) |
| Containerisatie | **Dockerfile** per service + **docker-compose** |
| API-stijl | REST/JSON (OpenAPI via NestJS Swagger-module) |

---

## 3. Architectuur

```
Finance/
├── docker-compose.yml
├── docs/
│   └── SPEC.md
├── frontend/                # React + Vite + MUI
│   ├── Dockerfile
│   └── src/
│       ├── pages/           # Dashboard, Categories, Accounts, Transactions
│       ├── components/
│       ├── api/             # API-client (typed)
│       └── types/
└── backend/                 # NestJS
    ├── Dockerfile
    └── src/
        ├── accounts/
        ├── categories/
        ├── transactions/    # income / expense / transfer (ledger)
        ├── reports/         # overzichten + forecast
        └── common/
```

**Communicatie:** Frontend → REST → NestJS → PostgreSQL.
NestJS genereert een OpenAPI-document op `/api/docs` (Swagger UI).

---

## 4. Domeinmodel (kernbeslissing)

In plaats van losse tabellen voor inkomsten, uitgaven en overboekingen gebruiken we
**één grootboek (`transactions`)** met een `type`. Dit houdt rekeningsaldo's altijd
kloppend en maakt de forecast simpel: het saldo van een rekening = som van alle
transactieregels op die rekening.

### Entiteiten

**Account** — een (virtuele) rekening.
- `id`, `name`, `type` (`CHECKING` | `SAVINGS` | `INVESTMENT` | `CASH`)
- `openingBalance` (beginsaldo bij aanmaken)
- `currency` (default `EUR`)
- `archived` (bool)
- afgeleid: `currentBalance` = `openingBalance` + som van transactieregels

**Category** — classificatie voor inkomsten/uitgaven.
- `id`, `name`, `kind` (`INCOME` | `EXPENSE`), `color` (optioneel, voor UI), `archived`

**Transaction** — één grootboekregel of -gebeurtenis.
- `id`, `type` (`INCOME` | `EXPENSE` | `TRANSFER`)
- `amount` (positief, in centen — integer, geen floats)
- `date`
- `description` (optioneel)
- `categoryId` (verplicht bij INCOME/EXPENSE, leeg bij TRANSFER)
- `accountId` (de rekening die geraakt wordt; bij INCOME = doelrekening, bij EXPENSE = bronrekening)
- `counterAccountId` (alleen bij TRANSFER: de doelrekening)

> **Bedragen** worden opgeslagen als integer in centen om afrondingsfouten te voorkomen.
> De frontend toont/parset euro's.

### Saldo-effect per type
| Type | `accountId` | `counterAccountId` |
|------|-------------|--------------------|
| INCOME | `+amount` | — |
| EXPENSE | `-amount` | — |
| TRANSFER | `-amount` (bron) | `+amount` (doel) |

### Relaties (vereenvoudigd)
```
Account 1 ──< Transaction (accountId)
Account 1 ──< Transaction (counterAccountId, alleen TRANSFER)
Category 1 ──< Transaction (categoryId, alleen INCOME/EXPENSE)
```

---

## 5. Functionele requirements (user stories)

### FR-1 — Inkomsten invoeren
> Als gebruiker wil ik maandelijkse inkomsten invoeren zodat ik mijn inkomen bijhoud.
- **AC1:** Ik kan een inkomst toevoegen met bedrag, datum, doelrekening en categorie (`kind=INCOME`).
- **AC2:** Na opslaan stijgt het saldo van de doelrekening met het bedrag.
- **AC3:** Bedrag moet > 0 zijn; datum en rekening zijn verplicht.

### FR-2 — Uitgaven per categorie invoeren
> Als gebruiker wil ik uitgaven invoeren per categorie.
- **AC1:** Ik kan een uitgave toevoegen met bedrag, datum, bronrekening en categorie (`kind=EXPENSE`).
- **AC2:** Na opslaan daalt het saldo van de bronrekening met het bedrag.
- **AC3:** Categorie is verplicht.

### FR-3 — Categorieën beheren
> Als gebruiker wil ik categorieën aanmaken en overzichten per categorie zien.
- **AC1:** Ik kan een nieuwe categorie aanmaken (`name`, `kind`, optioneel `color`).
- **AC2:** Ik kan een categorie hernoemen en archiveren (niet hard verwijderen als er transacties aan hangen).
- **AC3:** Per categorie zie ik het totaal per maand en het totaal over een periode.

### FR-4 — Rekeningen aanmaken
> Als gebruiker wil ik rekeningen aanmaken met een beginsaldo.
- **AC1:** Ik kan een rekening aanmaken met naam, type en beginsaldo.
- **AC2:** Het actuele saldo wordt live berekend uit beginsaldo + transacties.

### FR-5 — Geld overboeken tussen rekeningen
> Als gebruiker wil ik geld van de ene naar de andere rekening verplaatsen.
- **AC1:** Ik kies bron- en doelrekening, bedrag en datum.
- **AC2:** Na opslaan daalt het bronsaldo en stijgt het doelsaldo met hetzelfde bedrag.
- **AC3:** Bron en doel mogen niet dezelfde rekening zijn.
- **AC4:** Een transfer telt **niet** mee als inkomst of uitgave in categorie-overzichten.

### FR-6 — Overzichten & vooruitzicht
> Als gebruiker wil ik overzichten en een vooruitzicht van spaargeld + saldo's.
- **AC1:** Maandoverzicht: totaal inkomsten, totaal uitgaven, netto per maand.
- **AC2:** Per categorie: bedragen per maand.
- **AC3:** Forecast: projectie van saldo's/spaargeld op basis van het gemiddelde
  maandelijkse netto over de laatste N maanden (configureerbaar, default 3).
- **AC4:** Forecast toont een horizon van X maanden (default 12).

---

## 6. Niet-functionele requirements
- **NFR-1:** Bedragen altijd als integer (centen) opslaan; geen floating-point geld.
- **NFR-2:** Alle API-input gevalideerd via DTO's; nette 4xx-fouten met details.
- **NFR-3:** Lokaal opstartbaar met één commando: `docker compose up`.
- **NFR-4:** OpenAPI-doc beschikbaar op `/api/docs`.
- **NFR-5:** Tijdzone-onafhankelijke datums (opslaan als `DATE`, niet `TIMESTAMP`, voor maandtotalen).

---

## 7. API-ontwerp (REST)

Basis-URL: `/api`

### Accounts
| Methode | Pad | Omschrijving |
|---------|-----|--------------|
| `GET` | `/accounts` | Lijst incl. berekend `currentBalance` |
| `POST` | `/accounts` | Aanmaken (`name`, `type`, `openingBalance`, `currency`) |
| `GET` | `/accounts/:id` | Detail |
| `PATCH` | `/accounts/:id` | Bewerken / archiveren |

### Categories
| Methode | Pad | Omschrijving |
|---------|-----|--------------|
| `GET` | `/categories?kind=EXPENSE` | Lijst, filterbaar op kind |
| `POST` | `/categories` | Aanmaken (`name`, `kind`, `color?`) |
| `PATCH` | `/categories/:id` | Bewerken / archiveren |

### Transactions
| Methode | Pad | Omschrijving |
|---------|-----|--------------|
| `GET` | `/transactions?from=&to=&type=&categoryId=&accountId=` | Gefilterde lijst |
| `POST` | `/transactions` | Aanmaken (INCOME/EXPENSE/TRANSFER) |
| `PATCH` | `/transactions/:id` | Bewerken |
| `DELETE` | `/transactions/:id` | Verwijderen |

### Reports
| Methode | Pad | Omschrijving |
|---------|-----|--------------|
| `GET` | `/reports/monthly?year=2026` | Per maand: inkomsten, uitgaven, netto |
| `GET` | `/reports/by-category?from=&to=` | Totalen per categorie |
| `GET` | `/reports/forecast?horizonMonths=12&lookbackMonths=3` | Projectie saldo's/spaargeld |

### Voorbeeld — POST /transactions (TRANSFER)
```json
{
  "type": "TRANSFER",
  "amount": 25000,
  "date": "2026-06-22",
  "accountId": "acc_checking",
  "counterAccountId": "acc_savings",
  "description": "Maandelijkse spaarinleg"
}
```

---

## 8. Datamodel (PostgreSQL)

> ORM-voorstel: **Prisma** (sterke TS-typing, eenvoudige migraties). TypeORM is een
> goed alternatief en sluit nauw aan op NestJS — beslissing nog open.

```sql
CREATE TYPE account_type   AS ENUM ('CHECKING','SAVINGS','INVESTMENT','CASH');
CREATE TYPE category_kind  AS ENUM ('INCOME','EXPENSE');
CREATE TYPE txn_type       AS ENUM ('INCOME','EXPENSE','TRANSFER');

CREATE TABLE accounts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  type            account_type NOT NULL,
  opening_balance BIGINT NOT NULL DEFAULT 0,   -- centen
  currency        CHAR(3) NOT NULL DEFAULT 'EUR',
  archived        BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name      TEXT NOT NULL,
  kind      category_kind NOT NULL,
  color     TEXT,
  archived  BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE transactions (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type               txn_type NOT NULL,
  amount             BIGINT NOT NULL CHECK (amount > 0),   -- centen, altijd positief
  date               DATE NOT NULL,
  description        TEXT,
  category_id        UUID REFERENCES categories(id),
  account_id         UUID NOT NULL REFERENCES accounts(id),
  counter_account_id UUID REFERENCES accounts(id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- INCOME/EXPENSE hebben een categorie; TRANSFER niet
  CONSTRAINT cat_required CHECK (
    (type IN ('INCOME','EXPENSE') AND category_id IS NOT NULL AND counter_account_id IS NULL)
    OR
    (type = 'TRANSFER' AND category_id IS NULL AND counter_account_id IS NOT NULL
       AND counter_account_id <> account_id)
  )
);

CREATE INDEX idx_txn_date     ON transactions (date);
CREATE INDEX idx_txn_account  ON transactions (account_id);
CREATE INDEX idx_txn_category ON transactions (category_id);
```

---

## 9. Frontend (pagina's)

| Pagina | Inhoud |
|--------|--------|
| **Dashboard** | Totaal saldo, saldo per rekening, maand-netto, forecast-grafiek (spaargeld) |
| **Transacties** | Lijst + filters, formulier voor income/expense/transfer |
| **Categorieën** | CRUD + overzicht per categorie (bedrag per maand) |
| **Rekeningen** | CRUD + actueel saldo per rekening |

- **Componenten:** MUI `DataGrid` voor lijsten, `Dialog` voor formulieren, `Chart` (MUI X Charts of Recharts) voor forecast/overzichten.
- **Data:** TanStack Query tegen de typed API-client; bedragen in euro's getoond, in centen verstuurd.

---

## 10. Docker

**docker-compose** met drie services:

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: finance
      POSTGRES_USER: finance
      POSTGRES_PASSWORD: finance
    ports: ["5432:5432"]
    volumes: ["pgdata:/var/lib/postgresql/data"]

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgres://finance:finance@db:5432/finance
    ports: ["3000:3000"]
    depends_on: [db]

  frontend:
    build: ./frontend
    ports: ["5173:5173"]
    depends_on: [backend]

volumes:
  pgdata:
```

- **backend/Dockerfile:** multi-stage (build → run), Node 20-alpine.
- **frontend/Dockerfile:** build met Vite → serve via nginx (prod) of Vite dev-server (dev).

---

## 11. Open punten / beslissingen
1. **ORM:** Prisma (voorstel) vs TypeORM.
2. **Forecast-model:** simpel gemiddelde (v1) vs per-categorie projectie (later).
3. **Auth:** v1 single-user zonder login? Of meteen een simpele login?
4. **Terugkerende inkomsten/uitgaven:** automatisch genereren per maand, of handmatig invoeren?
5. **Frontend serve in prod:** nginx vs Node.

---

## 12. Toekomst (na v1)
- Inzichten-dashboard: trends, top-categorieën, maand-op-maand vergelijking.
- Investeringen: `INVESTMENT`-rekeningen met waardeontwikkeling.
- Budgetten per categorie met waarschuwingen.
- Import van bankafschriften (CSV/PSD2).
```
