<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '$lib/api';
  import { centsToEuro } from '$lib/money';
  import type { Account, Category, CategoryKind, ImportPreview, ImportRow } from '$lib/types';

  let accounts = $state<Account[]>([]);
  let categories = $state<Category[]>([]);
  let accountId = $state('');
  let csv = $state('');
  let fileName = $state('');

  let preview = $state<ImportPreview | null>(null);
  let error = $state('');
  let info = $state('');
  let busy = $state(false);

  // Per groep: gekozen categorie + (optioneel) nieuwe-categorie-invoer.
  let categoryByGroup = $state<Record<string, string>>({});
  let newCatName = $state<Record<string, string>>({});
  // Per regel (index): meenemen in import.
  let include = $state<Record<number, boolean>>({});

  interface Group {
    key: string;
    merchant: string;
    kind: CategoryKind;
    rows: ImportRow[];
    total: number;
    newCount: number;
  }

  const groups = $derived.by<Group[]>(() => {
    if (!preview) return [];
    const map = new Map<string, Group>();
    for (const r of preview.rows) {
      const kind = r.type as CategoryKind;
      const key = `${r.merchant}||${kind}`;
      let g = map.get(key);
      if (!g) {
        g = { key, merchant: r.merchant, kind, rows: [], total: 0, newCount: 0 };
        map.set(key, g);
      }
      g.rows.push(r);
      g.total += Math.abs(r.amountCents);
      if (!r.alreadyExists) g.newCount++;
    }
    return [...map.values()].sort((a, b) => b.total - a.total);
  });

  const newCount = $derived(preview ? preview.rows.filter((r) => !r.alreadyExists).length : 0);
  const existingCount = $derived(preview ? preview.rows.filter((r) => r.alreadyExists).length : 0);
  const selectedCount = $derived(
    preview ? preview.rows.filter((r) => include[r.index]).length : 0,
  );

  async function onFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    fileName = file.name;
    csv = await file.text();
  }

  async function runPreview() {
    error = '';
    info = '';
    preview = null;
    if (!accountId) {
      error = 'Kies eerst een rekening.';
      return;
    }
    if (!csv) {
      error = 'Kies eerst een CSV-bestand.';
      return;
    }
    busy = true;
    try {
      preview = await api.importPreview(accountId, csv);
      categoryByGroup = {};
      newCatName = {};
      const inc: Record<number, boolean> = {};
      for (const r of preview.rows) inc[r.index] = !r.alreadyExists;
      include = inc;
    } catch (e) {
      error = (e as Error).message;
    } finally {
      busy = false;
    }
  }

  function toggleGroup(g: Group, on: boolean) {
    for (const r of g.rows) include[r.index] = on;
  }

  async function createCategory(g: Group) {
    const name = (newCatName[g.key] ?? '').trim();
    if (!name) return;
    try {
      const cat = await api.createCategory({ name, kind: g.kind });
      categories = [...categories, cat];
      categoryByGroup[g.key] = cat.id;
      newCatName[g.key] = '';
    } catch (e) {
      error = (e as Error).message;
    }
  }

  function catsFor(kind: CategoryKind): Category[] {
    return categories.filter((c) => c.kind === kind && !c.archived);
  }

  async function commit() {
    error = '';
    info = '';
    if (!preview) return;
    // Groepen met geselecteerde regels maar zonder categorie blokkeren.
    const missing = groups.filter(
      (g) => g.rows.some((r) => include[r.index]) && !categoryByGroup[g.key],
    );
    if (missing.length) {
      error = `Kies een categorie voor: ${missing.map((m) => m.merchant).join(', ')}`;
      return;
    }
    const rows = preview.rows
      .filter((r) => include[r.index])
      .map((r) => ({
        type: r.type,
        amount: Math.abs(r.amountCents),
        date: r.date,
        categoryId: categoryByGroup[`${r.merchant}||${r.type}`],
        description: r.description,
        externalRef: r.externalRef,
      }));
    if (!rows.length) {
      error = 'Geen regels geselecteerd.';
      return;
    }
    busy = true;
    try {
      const res = await api.importCommit(accountId, rows);
      info = `${res.created} toegevoegd, ${res.skipped} overgeslagen (bestond al).`;
      await runPreview(); // ververs: toegevoegde regels worden nu "Bestaat al"
    } catch (e) {
      error = (e as Error).message;
    } finally {
      busy = false;
    }
  }

  onMount(async () => {
    try {
      [accounts, categories] = await Promise.all([api.accounts(), api.categories()]);
      if (accounts.length) accountId = accounts[0].id;
    } catch (e) {
      error = (e as Error).message;
    }
  });
</script>

<h2>Importeren (bankafschrift)</h2>
{#if error}<p class="error">{error}</p>{/if}
{#if info}<p class="pos" style="font-size:0.9rem">{info}</p>{/if}

<div class="card">
  <div class="form-row">
    <label class="field">
      Rekening
      <select bind:value={accountId}>
        {#each accounts as a}<option value={a.id}>{a.name}</option>{/each}
      </select>
    </label>
    <label class="field">
      CSV-bestand (SNS-formaat)
      <input type="file" accept=".csv,text/csv" onchange={onFile} />
    </label>
    <button onclick={runPreview} disabled={busy}>Voorbeeld tonen</button>
  </div>
  {#if fileName}<p style="margin:0.5rem 0 0; color:#607d8b; font-size:0.85rem;">Bestand: {fileName}</p>{/if}
</div>

{#if preview && preview.period}
  <div class="card">
    <strong>Periode:</strong> {preview.period.from} t/m {preview.period.to} ·
    <strong>{preview.rows.length}</strong> regels ·
    <span class="pos">{newCount} nieuw</span> ·
    <span class="muted">{existingCount} bestaat al</span> ·
    <strong>{selectedCount}</strong> geselecteerd
    <button style="float:right" onclick={commit} disabled={busy || selectedCount === 0}>
      {selectedCount} importeren
    </button>
  </div>

  {#each groups as g (g.key)}
    {@const allOn = g.rows.every((r) => include[r.index])}
    <div class="card group">
      <div class="ghead">
        <label class="gtitle">
          <input
            type="checkbox"
            checked={allOn}
            onchange={(e) => toggleGroup(g, (e.target as HTMLInputElement).checked)}
          />
          <strong>{g.merchant}</strong>
          <span class="muted">· {g.rows.length}× · {centsToEuro(g.total)} · {g.kind === 'INCOME' ? 'inkomst' : 'uitgave'}</span>
        </label>
        <div class="gcat">
          <select bind:value={categoryByGroup[g.key]}>
            <option value={undefined}>— categorie kiezen —</option>
            {#each catsFor(g.kind) as c}<option value={c.id}>{c.name}</option>{/each}
          </select>
          <input
            placeholder="➕ nieuwe categorie"
            bind:value={newCatName[g.key]}
            style="width:150px"
          />
          <button class="ghost" style="color:#1976d2" onclick={() => createCategory(g)}>maak</button>
        </div>
      </div>
      <table>
        <tbody>
          {#each g.rows as r}
            <tr style:opacity={r.alreadyExists ? 0.55 : 1}>
              <td style="width:30px"><input type="checkbox" bind:checked={include[r.index]} /></td>
              <td style="width:95px">{r.date}</td>
              <td>{r.description}</td>
              <td style="text-align:right" class={r.amountCents < 0 ? 'neg' : 'pos'}>{centsToEuro(r.amountCents)}</td>
              <td style="width:90px; text-align:right">
                {#if r.alreadyExists}<span class="badge-exist">bestaat al</span>{:else}<span class="badge-new">nieuw</span>{/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/each}

  {#if preview.systemOnly.length}
    <div class="card">
      <h2>Alleen in systeem (niet in deze CSV)</h2>
      <p style="color:#607d8b; margin-top:0; font-size:0.85rem;">
        Transacties die in deze periode wél in het systeem staan maar niet in het afschrift voorkomen.
      </p>
      <table>
        <thead><tr><th>Datum</th><th>Type</th><th>Omschrijving</th><th style="text-align:right">Bedrag</th></tr></thead>
        <tbody>
          {#each preview.systemOnly as t}
            <tr>
              <td>{t.date}</td>
              <td>{t.type}</td>
              <td>{t.description ?? ''}</td>
              <td style="text-align:right">{centsToEuro(t.amount)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{:else if preview}
  <div class="card"><p style="margin:0; color:#90a4ae;">Geen transacties gevonden in dit bestand.</p></div>
{/if}

<style>
  .muted { color: #90a4ae; }
  .group .ghead {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.6rem;
    margin-bottom: 0.5rem;
  }
  .gtitle { display: flex; align-items: center; gap: 0.5rem; font-size: 0.95rem; }
  .gcat { display: flex; align-items: center; gap: 0.4rem; }
  .badge-new { color: #2e7d32; font-weight: 600; font-size: 0.78rem; }
  .badge-exist { color: #90a4ae; font-size: 0.78rem; }
  td { font-size: 0.85rem; }
</style>
