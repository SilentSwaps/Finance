# Datamodel — Finance App

> Beheerd met **TypeORM** (PostgreSQL 16). Schema via migraties
> (`backend/src/migrations/`), entiteiten in `backend/src/**/**.entity.ts`.
> Authenticatie is **env-gebaseerd (single-user)** en heeft géén database-tabel.

## Kernidee

Eén **grootboek** (`transactions`) met een `type` houdt alle geldbewegingen bij.
Het saldo van een rekening wordt **afgeleid**, niet opgeslagen:

```
currentBalance = opening_balance
               + Σ INCOME   op deze rekening      (+)
               − Σ EXPENSE  op deze rekening      (−)
               − Σ TRANSFER vanaf deze rekening    (−)
               + Σ TRANSFER naar deze rekening     (+)
```

Alle bedragen zijn **integers in centen** (kolomtype `bigint`) — geen floats, geen
afrondingsfouten. De frontend rekent om naar/van euro's.

## ER-diagram

```mermaid
erDiagram
    accounts ||--o{ transactions : "account_id (geraakte rekening)"
    accounts ||--o{ transactions : "counter_account_id (TRANSFER-doel)"
    categories ||--o{ transactions : "category_id (INCOME/EXPENSE)"
    accounts ||--o{ recurring_transactions : "account_id"
    accounts ||--o{ recurring_transactions : "counter_account_id"
    categories ||--o{ recurring_transactions : "category_id"
    recurring_transactions ||--o{ transactions : "recurring_id (gegenereerd)"
    categories ||--|| budgets : "category_id (uniek)"

    accounts {
        uuid id PK
        text name
        enum type
        bigint opening_balance
        char currency
        bool archived
        timestamptz created_at
    }
    categories {
        uuid id PK
        text name
        enum kind
        text color
        bool archived
    }
    transactions {
        uuid id PK
        enum type
        bigint amount
        date date
        text description
        uuid category_id FK
        uuid account_id FK
        uuid counter_account_id FK
        timestamptz created_at
    }
    recurring_transactions {
        uuid id PK
        enum type
        bigint amount
        int day_of_month
        text description
        uuid category_id FK
        uuid account_id FK
        uuid counter_account_id FK
        date start_date
        date end_date
        bool active
        varchar last_generated_month
        timestamptz created_at
    }
    budgets {
        uuid id PK
        uuid category_id FK "uniek"
        bigint amount
    }
```

## Enums

| Enum | Waarden | Gebruikt door |
|------|---------|---------------|
| `account_type` | `CHECKING`, `SAVINGS`, `INVESTMENT`, `CASH` | `accounts.type` |
| `category_kind` | `INCOME`, `EXPENSE` | `categories.kind` |
| `txn_type` | `INCOME`, `EXPENSE`, `TRANSFER` | `transactions.type`, `recurring_transactions.type` |

---

## accounts — rekeningen

Een (virtuele) rekening. Saldo wordt afgeleid uit transacties.

| Kolom | Type | Null | Default | Omschrijving |
|-------|------|------|---------|--------------|
| `id` | uuid | nee | `uuid_generate_v4()` | PK |
| `name` | text | nee | | Naam |
| `type` | `account_type` | nee | | Soort rekening |
| `opening_balance` | bigint | nee | `0` | Beginsaldo (centen) |
| `currency` | char(3) | nee | `EUR` | Valuta |
| `archived` | boolean | nee | `false` | Gearchiveerd (niet hard verwijderen) |
| `created_at` | timestamptz | nee | `now()` | |

**Afgeleid (niet in DB):** `currentBalance` — berekend in `AccountsService.balanceMap()` via een SQL-subquery.

---

## categories — categorieën

Classificatie voor inkomsten/uitgaven. `TRANSFER` heeft géén categorie.

| Kolom | Type | Null | Default | Omschrijving |
|-------|------|------|---------|--------------|
| `id` | uuid | nee | `uuid_generate_v4()` | PK |
| `name` | text | nee | | Naam |
| `kind` | `category_kind` | nee | | `INCOME` of `EXPENSE` |
| `color` | text | ja | | Hex-kleur voor de UI |
| `archived` | boolean | nee | `false` | Gearchiveerd |

---

## transactions — het grootboek

Eén grootboekregel/-gebeurtenis. Centrale tabel.

| Kolom | Type | Null | Default | Omschrijving |
|-------|------|------|---------|--------------|
| `id` | uuid | nee | `uuid_generate_v4()` | PK |
| `type` | `txn_type` | nee | | `INCOME` / `EXPENSE` / `TRANSFER` |
| `amount` | bigint | nee | | Bedrag in centen, **altijd > 0** |
| `date` | date | nee | | Boekdatum (tijdzone-onafhankelijk) |
| `description` | text | ja | | Vrije omschrijving |
| `category_id` | uuid | ja | | FK → `categories` (verplicht bij INCOME/EXPENSE) |
| `account_id` | uuid | nee | | FK → `accounts` (geraakte rekening) |
| `counter_account_id` | uuid | ja | | FK → `accounts` (alleen TRANSFER-doel) |
| `recurring_id` | uuid | ja | | FK → `recurring_transactions` (gezet bij generatie; `ON DELETE SET NULL`) |
| `external_ref` | varchar(64) | ja | | Stabiele sleutel van een geïmporteerde bankregel (dedup bij CSV-import) |
| `created_at` | timestamptz | nee | `now()` | |

**Indexen:** `date`, `account_id`, `category_id`, `recurring_id`, `external_ref`.

> `external_ref` is een sha1 van `iban|datum|bedrag|volgnummer|omschrijving` uit het
> bankafschrift. Hierdoor is import idempotent: dezelfde regel wordt nooit dubbel
> toegevoegd, en de import-preview kan markeren wat al in het systeem staat
> (`POST /api/import/preview` en `/api/import/commit`).

> `recurring_id` koppelt een transactie aan het sjabloon dat hem genereerde. Hierdoor
> toont het overzicht een 🔁-markering en kun je een per ongeluk verwijderde transactie
> per maand herstellen (`POST /api/recurring/:id/generate` met `{ "month": "YYYY-MM" }`,
> idempotent: maakt niets dubbel). Een sjabloon verwijderen zet `recurring_id` op NULL
> en laat de transacties staan.

**Saldo-effect per type**

| Type | `account_id` | `counter_account_id` |
|------|--------------|----------------------|
| `INCOME` | `+amount` (doelrekening) | — |
| `EXPENSE` | `−amount` (bronrekening) | — |
| `TRANSFER` | `−amount` (bron) | `+amount` (doel) |

**Check-constraints**
- `amount > 0`
- Vormregel (DB + service `assertTxnShape`):
  - `INCOME`/`EXPENSE`: `category_id` verplicht, `counter_account_id` leeg.
  - `TRANSFER`: `category_id` leeg, `counter_account_id` verplicht én ≠ `account_id`.

> Dezelfde validatie zit zowel in de database (`@Check`) als in de servicelaag
> (`backend/src/common/txn-validation.ts`), zodat nette 4xx-fouten teruggegeven worden.

---

## recurring_transactions — terugkerende sjablonen

Genereert maandelijks een rij in `transactions`. Velden volgen `transactions`,
met extra plannings­velden.

| Kolom | Type | Null | Default | Omschrijving |
|-------|------|------|---------|--------------|
| `id` | uuid | nee | `uuid_generate_v4()` | PK |
| `type` | `txn_type` | nee | | Type van de te genereren transactie |
| `amount` | bigint | nee | | Bedrag in centen |
| `day_of_month` | int | nee | | Dag (1–28) waarop geboekt wordt |
| `description` | text | ja | | |
| `category_id` | uuid | ja | | FK → `categories` |
| `account_id` | uuid | nee | | FK → `accounts` |
| `counter_account_id` | uuid | ja | | FK → `accounts` (TRANSFER) |
| `start_date` | date | ja | | Vanaf welke maand genereren |
| `end_date` | date | ja | | Tot en met welke maand |
| `active` | boolean | nee | `true` | Inactief = niets genereren |
| `last_generated_month` | varchar(7) | ja | | `YYYY-MM`; voorkomt dubbele generatie |
| `created_at` | timestamptz | nee | `now()` | |

**Generatie** (`RecurringService.generateDue`): voor elke actieve template worden de
nog niet gegenereerde maanden t/m de huidige maand bepaald
(`backend/src/common/recurring-schedule.ts`), per maand een transactie aangemaakt en
`last_generated_month` bijgewerkt. Draait bij **opstart** (`OnApplicationBootstrap`)
en via **`POST /api/recurring/run`**.

---

## budgets — maandbudget per categorie

| Kolom | Type | Null | Default | Omschrijving |
|-------|------|------|---------|--------------|
| `id` | uuid | nee | `uuid_generate_v4()` | PK |
| `category_id` | uuid | nee | | FK → `categories`, **uniek** (max. 1 budget per categorie) |
| `amount` | bigint | nee | | Maandbudget in centen |

**Afgeleide status** (`BudgetsService.status(month)`): `spent` = som `EXPENSE` voor die
categorie in de maand; `remaining = amount − spent`; `exceeded = spent > amount`.

---

## Relaties (samengevat)

```
accounts   1 ──< transactions            (account_id)
accounts   1 ──< transactions            (counter_account_id, alleen TRANSFER)
categories 1 ──< transactions            (category_id, alleen INCOME/EXPENSE)
accounts   1 ──< recurring_transactions  (account_id / counter_account_id)
categories 1 ──< recurring_transactions  (category_id)
recurring  1 ──< transactions            (recurring_id, ON DELETE SET NULL)
categories 1 ──1 budgets                 (category_id, uniek)
```

Alle FK's gebruiken `ON DELETE NO ACTION` — een categorie of rekening met gekoppelde
transacties kan niet hard verwijderd worden; gebruik in plaats daarvan `archived`.

## Migraties

Het schema staat vast in `backend/src/migrations/*-Init.ts` en draait automatisch bij
het opstarten van de backend (`migrationsRun: true`, `synchronize: false`). Na het
wijzigen van een entity: `npm run migration:generate -- src/migrations/<Naam>`.
