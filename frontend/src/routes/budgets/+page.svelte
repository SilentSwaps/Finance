<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api';
  import { centsToEuro, euroToCents } from '$lib/money';
  import type { Budget, BudgetStatus, Category } from '$lib/types';

  let month = $state(new Date().toISOString().slice(0, 7));
  let statuses = $state<BudgetStatus[]>([]);
  let budgets = $state<Budget[]>([]);
  let categories = $state<Category[]>([]);
  let error = $state('');

  let categoryId = $state('');
  let amount = $state('');

  // Categorieën zonder bestaand budget (alleen uitgaven).
  const available = $derived(
    categories.filter(
      (c) => c.kind === 'EXPENSE' && !c.archived && !budgets.some((b) => b.categoryId === c.id),
    ),
  );

  function pct(s: BudgetStatus): number {
    return Math.min(100, Math.round((s.spent / s.amount) * 100));
  }

  async function load() {
    error = '';
    try {
      [statuses, budgets, categories] = await Promise.all([
        api.budgetStatus(month),
        api.budgets(),
        api.categories('EXPENSE'),
      ]);
    } catch (e) {
      error = (e as Error).message;
    }
  }

  async function create(e: Event) {
    e.preventDefault();
    error = '';
    try {
      await api.createBudget({ categoryId, amount: euroToCents(amount) });
      categoryId = '';
      amount = '';
      await load();
    } catch (err) {
      error = (err as Error).message;
    }
  }

  async function remove(id: string) {
    await api.deleteBudget(id);
    await load();
  }

  onMount(load);
</script>

<h2>Budgetten</h2>
{#if error}<p class="error">{error}</p>{/if}

<div class="card">
  <div class="form-row">
    <label class="field">Maand<input type="month" bind:value={month} onchange={load} /></label>
  </div>
</div>

<div class="card">
  <h2>Nieuw maandbudget</h2>
  <form class="form-row" onsubmit={create}>
    <label class="field">
      Categorie (uitgave)
      <select bind:value={categoryId} required>
        <option value="" disabled>Kies…</option>
        {#each available as c}<option value={c.id}>{c.name}</option>{/each}
      </select>
    </label>
    <label class="field">Maandbudget (€)<input type="number" step="0.01" min="0.01" bind:value={amount} required /></label>
    <button type="submit" disabled={!available.length}>Toevoegen</button>
  </form>
  {#if !available.length}
    <p style="color:#90a4ae; font-size:0.85rem; margin:0.5rem 0 0;">
      Alle uitgavencategorieën hebben al een budget (of er zijn nog geen uitgavencategorieën).
    </p>
  {/if}
</div>

<div class="card">
  <h2>Status — {month}</h2>
  {#each statuses as s}
    <div class="budget" class:over={s.exceeded}>
      <div class="head">
        <strong>{s.categoryName}</strong>
        <span>
          {centsToEuro(s.spent)} / {centsToEuro(s.amount)}
          {#if s.exceeded}
            <span class="badge">⚠ {centsToEuro(-s.remaining)} over</span>
          {:else}
            <span class="muted">nog {centsToEuro(s.remaining)}</span>
          {/if}
        </span>
      </div>
      <div class="track">
        <div class="fill" class:red={s.exceeded} style={`width:${pct(s)}%`}></div>
      </div>
      <button class="ghost" onclick={() => remove(s.budgetId)}>Verwijderen</button>
    </div>
  {:else}
    <p style="color:#90a4ae">Nog geen budgetten ingesteld.</p>
  {/each}
</div>

<style>
  .budget {
    margin-bottom: 1rem;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 0.9rem;
    margin-bottom: 0.3rem;
  }
  .track {
    background: #eceff1;
    border-radius: 8px;
    height: 12px;
    overflow: hidden;
  }
  .fill {
    background: #2e7d32;
    height: 100%;
  }
  .fill.red {
    background: #d32f2f;
  }
  .badge {
    color: #d32f2f;
    font-weight: 600;
  }
  .muted {
    color: #90a4ae;
  }
  .budget .ghost {
    color: #90a4ae;
    padding: 0.2rem 0;
    font-size: 0.78rem;
  }
</style>
