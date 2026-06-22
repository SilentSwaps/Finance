<script lang="ts">
  import { page } from '$app/stores';
  import { browser } from '$app/environment';
  import { goto } from '$app/navigation';
  import { clearToken, getToken } from '$lib/auth';
  let { children } = $props();

  const links = [
    { href: '/', label: 'Dashboard' },
    { href: '/transactions', label: 'Transacties' },
    { href: '/import', label: 'Importeren' },
    { href: '/recurring', label: 'Terugkerend' },
    { href: '/categories', label: 'Categorieën' },
    { href: '/budgets', label: 'Budgetten' },
    { href: '/accounts', label: 'Rekeningen' },
    { href: '/insights', label: 'Inzichten' },
  ];

  let loggedIn = $state(false);
  const isLoginPage = $derived($page.url.pathname === '/login');

  // Guard: her-evalueert bij elke navigatie (afhankelijk van het pad).
  $effect(() => {
    const path = $page.url.pathname;
    if (!browser) return;
    loggedIn = !!getToken();
    if (!loggedIn && path !== '/login') goto('/login');
  });

  function logout() {
    clearToken();
    loggedIn = false;
    goto('/login');
  }
</script>

<div class="app">
  <header>
    <h1>💶 Finance</h1>
    {#if loggedIn && !isLoginPage}
      <nav>
        {#each links as link}
          <a href={link.href} class:active={$page.url.pathname === link.href}>
            {link.label}
          </a>
        {/each}
        <button class="ghost" style="color:#607d8b" onclick={logout}>Uitloggen</button>
      </nav>
    {/if}
  </header>
  <main>
    {@render children()}
  </main>
</div>

<style>
  :global(body) {
    margin: 0;
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    background: #f4f6f8;
    color: #1a2027;
  }
  :global(*) {
    box-sizing: border-box;
  }
  .app {
    max-width: 1000px;
    margin: 0 auto;
    padding: 0 1rem 3rem;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 1.25rem 0;
  }
  h1 {
    font-size: 1.4rem;
    margin: 0;
  }
  nav {
    display: flex;
    gap: 0.5rem;
  }
  nav a {
    text-decoration: none;
    color: #5a6872;
    padding: 0.45rem 0.8rem;
    border-radius: 8px;
    font-weight: 500;
  }
  nav a.active {
    background: #1976d2;
    color: #fff;
  }
  :global(.card) {
    background: #fff;
    border-radius: 12px;
    padding: 1.25rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    margin-bottom: 1.25rem;
  }
  :global(h2) {
    font-size: 1.1rem;
    margin: 0 0 1rem;
  }
  :global(table) {
    width: 100%;
    border-collapse: collapse;
  }
  :global(th),
  :global(td) {
    text-align: left;
    padding: 0.55rem 0.5rem;
    border-bottom: 1px solid #eceff1;
    font-size: 0.92rem;
  }
  :global(th) {
    color: #78909c;
    font-weight: 600;
    text-transform: uppercase;
    font-size: 0.72rem;
    letter-spacing: 0.04em;
  }
  :global(input),
  :global(select) {
    padding: 0.5rem 0.6rem;
    border: 1px solid #cfd8dc;
    border-radius: 8px;
    font-size: 0.92rem;
    background: #fff;
  }
  :global(button) {
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 8px;
    background: #1976d2;
    color: #fff;
    font-weight: 600;
    cursor: pointer;
  }
  :global(button.ghost) {
    background: transparent;
    color: #d32f2f;
    padding: 0.3rem 0.5rem;
  }
  :global(.form-row) {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    align-items: end;
  }
  :global(.field) {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.78rem;
    color: #607d8b;
  }
  :global(.error) {
    color: #d32f2f;
    font-size: 0.85rem;
    margin: 0.5rem 0 0;
  }
  :global(.pos) {
    color: #2e7d32;
  }
  :global(.neg) {
    color: #d32f2f;
  }
</style>
