# Roadmap — Finance App

Status van het project en de geplande uitbreidingen. Afgeronde fases staan kort
bovenaan; daaronder de volgende uitbreidingen, geprioriteerd. Inschatting per item:
**S** (uren), **M** (dagen), **L** (week+).

> Achtergrond: [`SPEC.md`](SPEC.md) · datamodel: [`DATA_MODEL.md`](DATA_MODEL.md).

---

## ✅ Afgerond (Fase 0–3)

- **Fase 0** — env/config, global exception filter + logging, Jest-tests, TypeORM-migraties.
- **Fase 1** — transacties bewerken + filters, categorie×maand-matrix, instelbare forecast.
- **Fase 2** — terugkerende transacties, single-user JWT-auth.
- **Fase 3** — inzichten (netto/maand, top-categorieën, matrix), budgetten met waarschuwingen.

---

## 🔜 Volgende uitbreidingen

### Fase 4 — Robuustheid & automatisering
Wegwerken van bekende v1-beperkingen.

| # | Uitbreiding | Waarom | Effort |
|---|-------------|--------|--------|
| 4.1 | **Cron-scheduler voor terugkerende transacties** (`@nestjs/schedule`) | Nu alleen bij opstart + handmatige knop; een dagelijkse job genereert automatisch | S |
| 4.2 | **E2E- & frontend-tests** (supertest tegen een testdb, Playwright/Vitest voor UI) | Nu alleen unit-tests; integratie/regressie afdekken | M |
| 4.3 | **Health- & readiness-checks** (`/api/health`, db-ping) | Betere container-orchestratie en monitoring | S |
| 4.4 | **Soft-delete & audit** op transacties | Per ongeluk verwijderen terugdraaien; geschiedenis | M |

### Fase 5 — Multi-user
| # | Uitbreiding | Waarom | Effort |
|---|-------------|--------|--------|
| 5.1 | **`User`-entiteit + registratie/login** (bcrypt-hashes i.p.v. env-credentials) | Echte accounts i.p.v. één gedeelde login | M |
| 5.2 | **Data per gebruiker scopen** (`userId` op accounts/categories/… + guards) | Gescheiden huishoudboekjes | L |
| 5.3 | **Gedeelde huishoudens** (meerdere users op dezelfde data, rollen) | Samen budgetteren | L |

### Fase 6 — Diepere inzichten & rapportage (SPEC §12)
| # | Uitbreiding | Waarom | Effort |
|---|-------------|--------|--------|
| 6.1 | **Trenddashboard**: maand-op-maand, spaarquote, voortschrijdend gemiddelde | Meer dan losse totalen | M |
| 6.2 | **Budget-uitbreidingen**: rollover van restbudget, periodes (week/kwartaal), notificaties | Flexibeler budgetteren | M |
| 6.3 | **Export**: CSV en PDF-maandrapport | Delen / administratie | S |
| 6.4 | **Forecast per categorie** i.p.v. één gemiddelde | Nauwkeuriger vooruitzicht | M |

### Fase 7 — Beleggen & externe data (SPEC §12)
| # | Uitbreiding | Waarom | Effort |
|---|-------------|--------|--------|
| 7.1 | **Beleggingsrekeningen met waardeontwikkeling** (koersen/handmatige waardepunten) | `INVESTMENT`-type bestaat al maar zonder rendement | L |
| 7.2 | **Bankimport — CSV** (mapping naar transacties, dedup) | Minder handmatig invoeren | M |
| 7.3 | **Bankimport — PSD2/open banking** | Automatische sync met de bank | L |
| 7.4 | **Multi-currency** (wisselkoersen, omrekening in overzichten) | Rekeningen in andere valuta | L |

---

## Aanbevolen volgorde

1. **4.1 + 4.3** (scheduler + health) — kleine, hoog-renderende afronding van Fase 2.
2. **4.2** (tests) — fundament voordat multi-user de complexiteit verhoogt.
3. **Fase 5** (multi-user) — grootste architecturale stap; doe dit vóór 6/7 zodat
   nieuwe features meteen user-scoped zijn.
4. **Fase 6 → 7** naar behoefte.

> Let op: Fase 5.2 raakt elke tabel (`userId` + migraties + query-filters). Plan dit
> als één samenhangende migratie i.p.v. incrementeel per feature.
