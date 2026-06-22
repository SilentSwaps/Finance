<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api';
  import { centsToEuro } from '$lib/money';
  import type { Account, Forecast, MonthlyRow } from '$lib/types';

  let accounts = $state<Account[]>([]);
  let monthly = $state<MonthlyRow[]>([]);
  let forecast = $state<Forecast | null>(null);
  let error = $state('');

  // Forecast-instellingen (Fase 1.4)
  let horizon = $state(12);
  let lookback = $state(3);

  const totalBalance = $derived(accounts.reduce((sum, a) => sum + a.currentBalance, 0));
  const thisYear = new Date().getFullYear();
  const currentMonth = $derived(
    monthly.find((m) => m.month === `${thisYear}-${String(new Date().getMonth() + 1).padStart(2, '0')}`),
  );

  async function loadForecast() {
    forecast = await api.forecast(horizon, lookback);
  }

  onMount(async () => {
    try {
      [accounts, monthly] = await Promise.all([api.accounts(), api.monthly(thisYear)]);
      await loadForecast();
    } catch (e) {
      error = (e as Error).message;
    }
  });
</script>

<h2>Dashboard</h2>
{#if error}<p class="error">{error}</p>{/if}

<div class="card">
  <h2>Totaal saldo</h2>
  <p style="font-size: 2rem; font-weight: 700; margin: 0;">{centsToEuro(totalBalance)}</p>
  {#if currentMonth}
    <p style="margin: 0.5rem 0 0; color: #607d8b;">
      Deze maand netto:
      <span class={currentMonth.net >= 0 ? 'pos' : 'neg'}>{centsToEuro(currentMonth.net)}</span>
    </p>
  {/if}
</div>

<div class="card">
  <h2>Saldo per rekening</h2>
  <table>
    <thead><tr><th>Rekening</th><th>Type</th><th style="text-align:right">Saldo</th></tr></thead>
    <tbody>
      {#each accounts as a}
        <tr>
          <td>{a.name}</td>
          <td>{a.type}</td>
          <td style="text-align:right">{centsToEuro(a.currentBalance)}</td>
        </tr>
      {:else}
        <tr><td colspan="3">Nog geen rekeningen. Maak er een aan onder “Rekeningen”.</td></tr>
      {/each}
    </tbody>
  </table>
</div>

{#if forecast}
  <div class="card">
    <h2>Vooruitzicht (spaargeld / saldo)</h2>
    <div class="form-row" style="margin-bottom: 0.8rem;">
      <label class="field">
        Horizon (mnd)
        <input type="number" min="1" max="60" bind:value={horizon} onchange={loadForecast} style="width:90px" />
      </label>
      <label class="field">
        Op basis van laatste (mnd)
        <input type="number" min="1" max="36" bind:value={lookback} onchange={loadForecast} style="width:90px" />
      </label>
    </div>
    <p style="color:#607d8b; margin-top:0;">
      Gem. maandelijks netto (laatste {lookback} mnd):
      <strong class={forecast.avgMonthlyNet >= 0 ? 'pos' : 'neg'}>
        {centsToEuro(forecast.avgMonthlyNet)}
      </strong>
    </p>
    {@render ForecastBars(forecast.points)}
  </div>
{/if}

{#snippet ForecastBars(points: Forecast['points'])}
  {@const max = Math.max(...points.map((p) => Math.abs(p.projectedTotalBalance)), 1)}
  <div class="bars">
    {#each points as p}
      <div class="bar" title={`${p.month}: ${centsToEuro(p.projectedTotalBalance)}`}>
        <div class="fill" style={`height:${(Math.abs(p.projectedTotalBalance) / max) * 100}%`}></div>
        <span>{p.month.slice(5)}</span>
      </div>
    {/each}
  </div>
{/snippet}

<style>
  .bars {
    display: flex;
    align-items: flex-end;
    gap: 4px;
    height: 160px;
  }
  .bar {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    height: 100%;
    font-size: 0.65rem;
    color: #90a4ae;
  }
  .fill {
    width: 100%;
    background: #1976d2;
    border-radius: 4px 4px 0 0;
    min-height: 2px;
  }
</style>
