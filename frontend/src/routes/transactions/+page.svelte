<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api';
  import { centsToEuro, euroToCents } from '$lib/money';
  import type { Account, Category, Transaction, TxnType } from '$lib/types';

  let transactions = $state<Transaction[]>([]);
  let accounts = $state<Account[]>([]);
  let categories = $state<Category[]>([]);
  let error = $state('');

  // Formulier (create + edit)
  let editingId = $state<string | null>(null);
  let type = $state<TxnType>('EXPENSE');
  let amount = $state('');
  let date = $state(new Date().toISOString().slice(0, 10));
  let accountId = $state('');
  let counterAccountId = $state('');
  let categoryId = $state('');
  let description = $state('');

  // Filters
  let fType = $state<'' | TxnType>('');
  let fAccount = $state('');
  let fCategory = $state('');
  let fFrom = $state('');
  let fTo = $state('');
  let fRecurringOnly = $state(false);

  const filteredCategories = $derived(
    categories.filter((c) => (type === 'INCOME' ? c.kind === 'INCOME' : c.kind === 'EXPENSE')),
  );
  // "Alleen terugkerend" filtert client-side op de al geladen lijst.
  const visibleTransactions = $derived(
    fRecurringOnly ? transactions.filter((t) => t.recurringId) : transactions,
  );
  const accountName = (id: string | null) => accounts.find((a) => a.id === id)?.name ?? '—';

  async function loadTransactions() {
    const params: Record<string, string> = {};
    if (fType) params.type = fType;
    if (fAccount) params.accountId = fAccount;
    if (fCategory) params.categoryId = fCategory;
    if (fFrom) params.from = fFrom;
    if (fTo) params.to = fTo;
    transactions = await api.transactions(params);
  }

  async function loadAll() {
    try {
      [accounts, categories] = await Promise.all([api.accounts(), api.categories()]);
      if (!accountId && accounts.length) accountId = accounts[0].id;
      await loadTransactions();
    } catch (e) {
      error = (e as Error).message;
    }
  }

  function resetForm() {
    editingId = null;
    amount = '';
    description = '';
    counterAccountId = '';
    categoryId = '';
    type = 'EXPENSE';
    date = new Date().toISOString().slice(0, 10);
  }

  function startEdit(t: Transaction) {
    editingId = t.id;
    type = t.type;
    amount = (t.amount / 100).toString();
    date = t.date;
    accountId = t.accountId;
    counterAccountId = t.counterAccountId ?? '';
    categoryId = t.categoryId ?? '';
    description = t.description ?? '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(e: Event) {
    e.preventDefault();
    error = '';
    const body = {
      type,
      amount: euroToCents(amount),
      date,
      description: description || undefined,
      accountId,
      categoryId: type === 'TRANSFER' ? undefined : categoryId,
      counterAccountId: type === 'TRANSFER' ? counterAccountId : undefined,
    };
    try {
      if (editingId) {
        await api.updateTransaction(editingId, body);
      } else {
        await api.createTransaction(body);
      }
      resetForm();
      await loadTransactions();
    } catch (err) {
      error = (err as Error).message;
    }
  }

  async function remove(id: string) {
    await api.deleteTransaction(id);
    if (editingId === id) resetForm();
    await loadTransactions();
  }

  function signed(t: Transaction): string {
    const sign = t.type === 'INCOME' ? '+' : t.type === 'EXPENSE' ? '-' : '';
    return `${sign}${centsToEuro(t.amount)}`;
  }

  onMount(loadAll);
</script>

<h2>Transacties</h2>
{#if error}<p class="error">{error}</p>{/if}

<div class="card">
  <h2>{editingId ? 'Transactie bewerken' : 'Nieuwe transactie'}</h2>
  <form class="form-row" onsubmit={submit}>
    <label class="field">
      Type
      <select bind:value={type}>
        <option value="EXPENSE">Uitgave</option>
        <option value="INCOME">Inkomst</option>
        <option value="TRANSFER">Overboeking</option>
      </select>
    </label>

    <label class="field">Bedrag (€)<input type="number" step="0.01" min="0.01" bind:value={amount} required /></label>
    <label class="field">Datum<input type="date" bind:value={date} required /></label>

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
          {#each accounts.filter((a) => a.id !== accountId) as a}
            <option value={a.id}>{a.name}</option>
          {/each}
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

    <label class="field">Omschrijving<input bind:value={description} /></label>
    <button type="submit">{editingId ? 'Opslaan' : 'Toevoegen'}</button>
    {#if editingId}
      <button type="button" class="ghost" style="color:#607d8b" onclick={resetForm}>Annuleer</button>
    {/if}
  </form>
</div>

<div class="card">
  <div class="form-row">
    <label class="field">
      Type
      <select bind:value={fType} onchange={loadTransactions}>
        <option value="">Alle</option>
        <option value="EXPENSE">Uitgave</option>
        <option value="INCOME">Inkomst</option>
        <option value="TRANSFER">Overboeking</option>
      </select>
    </label>
    <label class="field">
      Rekening
      <select bind:value={fAccount} onchange={loadTransactions}>
        <option value="">Alle</option>
        {#each accounts as a}<option value={a.id}>{a.name}</option>{/each}
      </select>
    </label>
    <label class="field">
      Categorie
      <select bind:value={fCategory} onchange={loadTransactions}>
        <option value="">Alle</option>
        {#each categories as c}<option value={c.id}>{c.name}</option>{/each}
      </select>
    </label>
    <label class="field">Van<input type="date" bind:value={fFrom} onchange={loadTransactions} /></label>
    <label class="field">Tot<input type="date" bind:value={fTo} onchange={loadTransactions} /></label>
    <label class="field" style="flex-direction: row; align-items: center; gap: 0.4rem;">
      <input type="checkbox" bind:checked={fRecurringOnly} />
      🔁 Alleen terugkerend
    </label>
  </div>
</div>

<div class="card">
  <table>
    <thead>
      <tr><th>Datum</th><th>Type</th><th>Rekening</th><th>Categorie</th><th>Omschrijving</th><th style="text-align:right">Bedrag</th><th></th></tr>
    </thead>
    <tbody>
      {#each visibleTransactions as t}
        <tr class:editing={editingId === t.id}>
          <td>{t.date}</td>
          <td>
            {t.type}
            {#if t.recurringId}<span class="recur" title="Uit terugkerend sjabloon">🔁</span>{/if}
          </td>
          <td>
            {accountName(t.accountId)}
            {#if t.type === 'TRANSFER'}→ {accountName(t.counterAccountId)}{/if}
          </td>
          <td>{t.category?.name ?? '—'}</td>
          <td>{t.description ?? ''}</td>
          <td style="text-align:right" class={t.type === 'INCOME' ? 'pos' : t.type === 'EXPENSE' ? 'neg' : ''}>
            {signed(t)}
          </td>
          <td style="text-align:right; white-space:nowrap">
            <button class="ghost" style="color:#1976d2" onclick={() => startEdit(t)}>✎</button>
            <button class="ghost" onclick={() => remove(t.id)}>✕</button>
          </td>
        </tr>
      {:else}
        <tr><td colspan="7">Geen transacties voor deze filters.</td></tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  tr.editing {
    background: #e3f2fd;
  }
  .recur {
    font-size: 0.8rem;
    margin-left: 0.25rem;
  }
</style>
