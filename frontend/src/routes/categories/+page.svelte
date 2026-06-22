<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api';
  import { centsToEuro } from '$lib/money';
  import type { Category, CategoryKind, CategoryRow } from '$lib/types';

  let categories = $state<Category[]>([]);
  let totals = $state<CategoryRow[]>([]);
  let error = $state('');

  // Periode: een maand (YYYY-MM) of "alle tijd".
  let month = $state(new Date().toISOString().slice(0, 7));
  let allTime = $state(false);

  let name = $state('');
  let kind = $state<CategoryKind>('EXPENSE');
  let color = $state('#1976d2');

  function totalFor(id: string): number {
    return totals.find((t) => t.categoryId === id)?.total ?? 0;
  }

  // Totaal uitgaven in de gekozen periode.
  const expenseTotal = $derived(
    categories
      .filter((c) => c.kind === 'EXPENSE')
      .reduce((sum, c) => sum + totalFor(c.id), 0),
  );

  function monthRange(m: string): { from: string; to: string } {
    const [y, mo] = m.split('-').map(Number);
    const lastDay = new Date(y, mo, 0).getDate();
    return { from: `${m}-01`, to: `${m}-${String(lastDay).padStart(2, '0')}` };
  }

  async function load() {
    error = '';
    try {
      const totalsPromise = allTime
        ? api.byCategory()
        : (() => {
            const { from, to } = monthRange(month);
            return api.byCategory(from, to);
          })();
      [categories, totals] = await Promise.all([api.categories(), totalsPromise]);
    } catch (e) {
      error = (e as Error).message;
    }
  }

  async function create(e: Event) {
    e.preventDefault();
    error = '';
    try {
      await api.createCategory({ name, kind, color });
      name = '';
      await load();
    } catch (err) {
      error = (err as Error).message;
    }
  }

  async function toggleArchive(c: Category) {
    await api.updateCategory(c.id, { archived: !c.archived });
    await load();
  }

  onMount(load);
</script>

<h2>Categorieën</h2>
{#if error}<p class="error">{error}</p>{/if}

<div class="card">
  <h2>Nieuwe categorie</h2>
  <form class="form-row" onsubmit={create}>
    <label class="field">Naam<input bind:value={name} required /></label>
    <label class="field">
      Soort
      <select bind:value={kind}>
        <option value="EXPENSE">Uitgave</option>
        <option value="INCOME">Inkomst</option>
      </select>
    </label>
    <label class="field">Kleur<input type="color" bind:value={color} /></label>
    <button type="submit">Toevoegen</button>
  </form>
</div>

<div class="card">
  <div class="form-row" style="justify-content: space-between;">
    <div class="form-row">
      <label class="field">
        Maand
        <input type="month" bind:value={month} disabled={allTime} onchange={load} />
      </label>
      <label class="field" style="flex-direction: row; align-items: center; gap: 0.4rem;">
        <input type="checkbox" bind:checked={allTime} onchange={load} />
        Alle tijd
      </label>
    </div>
    <div class="field" style="text-align: right;">
      Totaal uitgaven {allTime ? '(alle tijd)' : month}
      <strong class="neg" style="font-size: 1.1rem;">{centsToEuro(expenseTotal)}</strong>
    </div>
  </div>
</div>

<div class="card">
  <table>
    <thead>
      <tr><th>Categorie</th><th>Soort</th><th style="text-align:right">Totaal</th><th></th></tr>
    </thead>
    <tbody>
      {#each categories as c}
        <tr style:opacity={c.archived ? 0.5 : 1}>
          <td>
            <span style={`display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:${c.color ?? '#ccc'}`}></span>
            {c.name}
          </td>
          <td>{c.kind === 'INCOME' ? 'Inkomst' : 'Uitgave'}</td>
          <td style="text-align:right">{centsToEuro(totalFor(c.id))}</td>
          <td style="text-align:right">
            <button class="ghost" onclick={() => toggleArchive(c)}>
              {c.archived ? 'Herstel' : 'Archiveer'}
            </button>
          </td>
        </tr>
      {:else}
        <tr><td colspan="4">Nog geen categorieën.</td></tr>
      {/each}
    </tbody>
  </table>
</div>
