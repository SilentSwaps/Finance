<script lang="ts">
  import { goto } from '$app/navigation';
  import { api } from '$lib/api';
  import { setToken } from '$lib/auth';

  let username = $state('');
  let password = $state('');
  let error = $state('');
  let busy = $state(false);

  async function submit(e: Event) {
    e.preventDefault();
    error = '';
    busy = true;
    try {
      const { access_token } = await api.login(username, password);
      setToken(access_token);
      await goto('/');
    } catch (err) {
      error = (err as Error).message;
    } finally {
      busy = false;
    }
  }
</script>

<div class="login-wrap">
  <form class="card login" onsubmit={submit}>
    <h2>💶 Inloggen</h2>
    {#if error}<p class="error">{error}</p>{/if}
    <label class="field">Gebruikersnaam<input bind:value={username} required autocomplete="username" /></label>
    <label class="field">
      Wachtwoord
      <input type="password" bind:value={password} required autocomplete="current-password" />
    </label>
    <button type="submit" disabled={busy}>{busy ? 'Bezig…' : 'Inloggen'}</button>
  </form>
</div>

<style>
  .login-wrap {
    display: flex;
    justify-content: center;
    padding-top: 8vh;
  }
  .login {
    width: 320px;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .login .field {
    font-size: 0.85rem;
  }
  .login input {
    width: 100%;
  }
</style>
