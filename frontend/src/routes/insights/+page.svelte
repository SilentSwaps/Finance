<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api';
  import { centsToEuro } from '$lib/money';
  import type { CategoryMatrix, CategoryRow, MonthlyRow } from '$lib/types';

  const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

  let year = $state(new Date().getFullYear());
  let matrix = $state<CategoryMatrix | null>(null);
  let monthly = $state<MonthlyRow[]>([]);
  let topExpenses = $state<CategoryRow[]>([]);
  let error = $state('');

  const expenseRows = $derived(matrix?.rows.filter((r) => r.kind === 'EXPENSE') ?? []);
  const incomeRows = $derived(matrix?.rows.filter((r) => r.kind === 'INCOME') ?? []);

  // Netto per maand + grootste daling/stijging t.o.v. vorige maand.
  const maxAbsNet = $derived(Math.max(...monthly.map((m) => Math.abs(m.net)), 1));
  const maxExpense = $derived(Math.max(...topExpenses.map((c) => c.total), 1));

  function monthIndex(m: string): number {
    return Number(m.slice(5, 7)) - 1;
  }
  function monthTotal(rows: CategoryMatrix['rows'], monthIdx: number): number {
    return rows.reduce((sum, r) => sum + r.monthly[monthIdx], 0);
  }

  async function load() {
    error = '';
    try {
      const [m, mo, cats] = await Promise.all([
        api.categoryMatrix(year),
        api.monthly(year),
        api.byCategory(`${year}-01-01`, `${year}-12-31`),
      ]);
      matrix = m;
      monthly = mo;
      topExpenses = cats.filter((c) => c.kind === 'EXPENSE').slice(0, 8);
    } catch (e) {
      error = (e as Error).message;
    }
  }

  onMount(load);
</script>

<h2>Inzichten</h2>
{#if error}<p class="error">{error}</p>{/if}

<div class="card">
  <div class="form-row">
    <label class="field">
      Jaar
      <input type="number" bind:value={year} onchange={load} style="width: 110px" />
    </label>
  </div>
</div>

<div class="card">
  <h2>Netto per maand — {year}</h2>
  <div class="bars">
    {#each MONTHS as label, i}
      {@const row = monthly.find((m) => monthIndex(m.month) === i)}
      {@const net = row?.net ?? 0}
      <div class="bar" title={`${label}: ${centsToEuro(net)}`}>
        <div class="track">
          <div
            class="fill {net >= 0 ? 'up' : 'down'}"
            style={`height:${(Math.abs(net) / maxAbsNet) * 100}%`}
          ></div>
        </div>
        <span>{label}</span>
      </div>
    {/each}
  </div>
</div>

<div class="card">
  <h2>Top uitgaven-categorieën — {year}</h2>
  {#each topExpenses as c}
    <div class="toprow">
      <span class="toplabel">{c.categoryName}</span>
      <div class="topbar"><div class="topfill" style={`width:${(c.total / maxExpense) * 100}%`}></div></div>
      <span class="topval">{centsToEuro(c.total)}</span>
    </div>
  {:else}
    <p style="color:#90a4ae">Geen uitgaven in {year}.</p>
  {/each}
</div>

{#snippet matrixTable(title: string, rows: CategoryMatrix['rows'])}
  <div class="card">
    <h2>{title} per maand — {year}</h2>
    <div style="overflow-x:auto">
      <table>
        <thead>
          <tr>
            <th>Categorie</th>
            {#each MONTHS as m}<th style="text-align:right">{m}</th>{/each}
            <th style="text-align:right">Totaal</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as r}
            <tr>
              <td style="white-space:nowrap">{r.categoryName}</td>
              {#each r.monthly as cents}
                <td style="text-align:right" class={cents === 0 ? 'muted' : ''}>
                  {cents === 0 ? '–' : centsToEuro(cents)}
                </td>
              {/each}
              <td style="text-align:right"><strong>{centsToEuro(r.total)}</strong></td>
            </tr>
          {:else}
            <tr><td colspan="14">Geen data voor {year}.</td></tr>
          {/each}
        </tbody>
        {#if rows.length}
          <tfoot>
            <tr>
              <td><strong>Totaal</strong></td>
              {#each MONTHS as _, i}
                <td style="text-align:right"><strong>{centsToEuro(monthTotal(rows, i))}</strong></td>
              {/each}
              <td style="text-align:right"><strong>{centsToEuro(rows.reduce((s, r) => s + r.total, 0))}</strong></td>
            </tr>
          </tfoot>
        {/if}
      </table>
    </div>
  </div>
{/snippet}

{@render matrixTable('Uitgaven', expenseRows)}
{@render matrixTable('Inkomsten', incomeRows)}

<style>
  .muted {
    color: #cfd8dc;
  }
  td,
  th {
    font-size: 0.82rem;
    padding: 0.4rem 0.45rem;
  }
  tfoot td {
    border-top: 2px solid #cfd8dc;
  }

  /* Netto-per-maand grafiek */
  .bars {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    height: 160px;
  }
  .bar {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    height: 100%;
    font-size: 0.68rem;
    color: #90a4ae;
  }
  .track {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: flex-end;
  }
  .fill {
    width: 100%;
    border-radius: 4px 4px 0 0;
    min-height: 2px;
  }
  .fill.up {
    background: #2e7d32;
  }
  .fill.down {
    background: #d32f2f;
  }

  /* Top-categorieën balken */
  .toprow {
    display: grid;
    grid-template-columns: 160px 1fr 110px;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 0.4rem;
    font-size: 0.85rem;
  }
  .toplabel {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .topbar {
    background: #eceff1;
    border-radius: 6px;
    height: 14px;
  }
  .topfill {
    background: #1976d2;
    height: 100%;
    border-radius: 6px;
  }
  .topval {
    text-align: right;
  }
</style>
