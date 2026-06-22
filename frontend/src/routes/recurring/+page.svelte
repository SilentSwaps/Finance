<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api';
  import { centsToEuro, euroToCents } from '$lib/money';
  import type { Account, Category, RecurringTransaction, TxnType } from '$lib/types';

  let items = $state<RecurringTransaction[]>([]);
  let accounts = $state<Account[]>([]);
  let categories = $state<Category[]>([]);
  let error = $state('');
  let info = $state('');

  // Per sjabloon: gekozen maand voor handmatig (her)aanmaken.
  const thisMonth = new Date().toISOString().slice(0, 7);
  let backfillMonth = $state<Record<string, string>>({});

  let type = $state<TxnType>('EXPENSE');
  let amount = $state('');
  let dayOfMonth = $state(1);
  let accountId = $state('');
  let counterAccountId = $state('');
  let categoryId = $state('');
  let description = $state('');
  let startDate = $state('');
  let endDate = $state('');

  const filteredCategories = $derived(
    categories.filter((c) => (type === 'INCOME' ? c.kind === 'INCOME' : c.kind === 'EXPENSE')),
  );
  const accountName = (id: string | null) => accounts.find((a) => a.id === id)?.name ?? '—';
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? '—';

  async function load() {
    try {
      [items, accounts, categories] = await Promise.all([
        api.recurring(),
        api.accounts(),
        api.categories(),
      ]);
      if (!accountId && accounts.length) accountId = accounts[0].id;
    } catch (e) {
      error = (e as Error).message;
    }
  }

  async function create(e: Event) {
    e.preventDefault();
    error = '';
    try {
      await api.createRecurring({
        type,
        amount: euroToCents(amount),
        dayOfMonth,
        description: description || undefined,
        accountId,
        categoryId: type === 'TRANSFER' ? undefined : categoryId,
        counterAccountId: type === 'TRANSFER' ? counterAccountId : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      amount = '';
      description = '';
      await load();
    } catch (err) {
      error = (err as Error).message;
    }
  }

  async function toggleActive(r: RecurringTransaction) {
    await api.updateRecurring(r.id, { active: !r.active });
    await load();
  }

  async function remove(id: string) {
    await api.deleteRecurring(id);
    await load();
  }

  async function runNow() {
    error = '';
    info = '';
    try {
      const { generated } = await api.runRecurring();
      info = `${generated} transactie(s) gegenereerd.`;
      await load();
    } catch (err) {
      error = (err as Error).message;
    }
  }

  // Handmatig een (verwijderde) maand opnieuw aanmaken voor één sjabloon.
  async function backfill(id: string) {
    error = '';
    info = '';
    const month = backfillMonth[id] || thisMonth;
    try {
      const { created } = await api.generateRecurringMonth(id, month);
      info = created
        ? `Transactie voor ${month} aangemaakt.`
        : `Voor ${month} bestaat al een transactie — niets aangemaakt.`;
    } catch (err) {
      error = (err as Error).message;
    }
  }

  onMount(load);
</script>

<h2>Terugkerende transacties</h2>
{#if error}<p class="error">{error}</p>{/if}
{#if info}<p class="pos" style="font-size:0.9rem">{info}</p>{/if}

<div class="card">
  <h2>Nieuw sjabloon</h2>
  <form class="form-row" onsubmit={create}>
    <label class="field">
      Type
      <select bind:value={type}>
        <option value="EXPENSE">Uitgave</option>
        <option value="INCOME">Inkomst</option>
        <option value="TRANSFER">Overboeking</option>
      </select>
    </label>
    <label class="field">Bedrag (€)<input type="number" step="0.01" min="0.01" bind:value={amount} required /></label>
    <label class="field">Dag v/d maand<input type="number" min="1" max="28" bind:value={dayOfMonth} required style="width:90px" /></label>

    <label class="field">
      {type === 'INCOME' ? 'Doelrekening' : 'Bronrekening'}
      <select bind:value={accountId} required>
        {#each accounts as a}<option value={a.id}>{a.name}</option>{/each}
      </select>
    </label>

    {#if type === 'TRANSFER'}
      <label class="field">
        Doelrekening
        <select bind:value={counterAccountId} required>
          <option value="" disabled>Kies…</option>
          {#each accounts.filter((a) => a.id !== accountId) as a}<option value={a.id}>{a.name}</option>{/each}
        </select>
      </label>
    {:else}
      <label class="field">
        Categorie
        <select bind:value={categoryId} required>
          <option value="" disabled>Kies…</option>
          {#each filteredCategories as c}<option value={c.id}>{c.name}</option>{/each}
        </select>
      </label>
    {/if}

    <label class="field">Vanaf (optioneel)<input type="date" bind:value={startDate} /></label>
    <label class="field">Tot (optioneel)<input type="date" bind:value={endDate} /></label>
    <label class="field">Omschrijving<input bind:value={description} /></label>
    <button type="submit">Toevoegen</button>
  </form>
</div>

<div class="card">
  <div class="form-row" style="justify-content: space-between; align-items: center;">
    <p style="margin:0; color:#607d8b; font-size:0.88rem;">
      Genereert maandelijks transacties. Draait automatisch bij opstart; je kunt ook nu bijwerken.
    </p>
    <button onclick={runNow}>Genereer openstaande nu</button>
  </div>
</div>

<div class="card">
  <h2>Sjablonen</h2>
  <table>
    <thead>
      <tr>
        <th>Type</th><th>Bedrag</th><th>Dag</th><th>Rekening</th><th>Categorie</th><th>Laatst</th>
        <th>Maand (her)aanmaken</th><th>Actief</th><th></th>
      </tr>
    </thead>
    <tbody>
      {#each items as r}
        <tr style:opacity={r.active ? 1 : 0.5}>
          <td>{r.type}</td>
          <td>{centsToEuro(r.amount)}</td>
          <td>{r.dayOfMonth}</td>
          <td>
            {accountName(r.accountId)}
            {#if r.type === 'TRANSFER'}→ {accountName(r.counterAccountId)}{/if}
          </td>
          <td>{r.type === 'TRANSFER' ? '—' : categoryName(r.categoryId)}</td>
          <td>{r.lastGeneratedMonth ?? '—'}</td>
          <td style="white-space:nowrap">
            <input type="month" bind:value={backfillMonth[r.id]} placeholder={thisMonth} style="width:140px" />
            <button onclick={() => backfill(r.id)}>Aanmaken</button>
          </td>
          <td><input type="checkbox" checked={r.active} onchange={() => toggleActive(r)} /></td>
          <td style="text-align:right"><button class="ghost" onclick={() => remove(r.id)}>✕</button></td>
        </tr>
      {:else}
        <tr><td colspan="9">Nog geen sjablonen.</td></tr>
      {/each}
    </tbody>
  </table>
  <p style="margin:0.6rem 0 0; color:#90a4ae; font-size:0.82rem;">
    Tip: per ongeluk een gegenereerde transactie verwijderd? Kies hier de betreffende maand en klik
    “Aanmaken” om hem te herstellen. Bestaat hij nog, dan wordt er niets dubbel aangemaakt.
  </p>
</div>
