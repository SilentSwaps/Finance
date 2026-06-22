<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api';
  import { centsToEuro, euroToCents } from '$lib/money';
  import type { Account, AccountType } from '$lib/types';

  let accounts = $state<Account[]>([]);
  let error = $state('');

  let name = $state('');
  let type = $state<AccountType>('CHECKING');
  let openingBalance = $state('0');

  async function load() {
    try {
      accounts = await api.accounts();
    } catch (e) {
      error = (e as Error).message;
    }
  }

  async function create(e: Event) {
    e.preventDefault();
    error = '';
    try {
      await api.createAccount({ name, type, openingBalance: euroToCents(openingBalance) });
      name = '';
      openingBalance = '0';
      await load();
    } catch (err) {
      error = (err as Error).message;
    }
  }

  async function toggleArchive(a: Account) {
    await api.updateAccount(a.id, { archived: !a.archived });
    await load();
  }

  onMount(load);
</script>

<h2>Rekeningen</h2>
{#if error}<p class="error">{error}</p>{/if}

<div class="card">
  <h2>Nieuwe rekening</h2>
  <form class="form-row" onsubmit={create}>
    <label class="field">Naam<input bind:value={name} required /></label>
    <label class="field">
      Type
      <select bind:value={type}>
        <option value="CHECKING">Betaalrekening</option>
        <option value="SAVINGS">Spaarrekening</option>
        <option value="INVESTMENT">Beleggen</option>
        <option value="CASH">Contant</option>
      </select>
    </label>
    <label class="field">Beginsaldo (€)<input type="number" step="0.01" bind:value={openingBalance} /></label>
    <button type="submit">Toevoegen</button>
  </form>
</div>

<div class="card">
  <table>
    <thead>
      <tr><th>Naam</th><th>Type</th><th style="text-align:right">Saldo</th><th></th></tr>
    </thead>
    <tbody>
      {#each accounts as a}
        <tr style:opacity={a.archived ? 0.5 : 1}>
          <td>{a.name}</td>
          <td>{a.type}</td>
          <td style="text-align:right">{centsToEuro(a.currentBalance)}</td>
          <td style="text-align:right">
            <button class="ghost" onclick={() => toggleArchive(a)}>
              {a.archived ? 'Herstel' : 'Archiveer'}
            </button>
          </td>
        </tr>
      {:else}
        <tr><td colspan="4">Nog geen rekeningen.</td></tr>
      {/each}
    </tbody>
  </table>
</div>
