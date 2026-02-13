<script lang="ts">
  import { goto } from '$app/navigation';
  let searchQuery = '';
  const goToSearch = () => {
    goto(`/search?query=${encodeURIComponent(searchQuery)}`);
  };
</script>

<svelte:head>
  <title>SichrPlace – Student Apartments in Aachen</title>
</svelte:head>

<main class="page">
  <section class="hero">
    <h1>SichrPlace</h1>
    <p>Find verified student apartments in Aachen without scams.</p>

    <form class="search" on:submit|preventDefault={goToSearch}>
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Search by street, neighborhood, or dorm…"
      />
      <button type="submit">Search</button>
    </form>

    <nav class="nav-links">
      <a href="/search">Browse all</a>
      <a href="/auth/login">Login</a>
      <a href="/auth/register">Sign up</a>
    </nav>
  </section>

  <section>
    <h2>Featured apartments</h2>
    <p>Coming soon: live listings connected to our MSSQL backend.</p>
  </section>
</main>
