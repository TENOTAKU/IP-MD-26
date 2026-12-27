<script lang="ts">
	let { children } = $props();
</script>

<header>
	<nav>
		<a href="/week7">หน้าทรัพยากร</a>
		<a href="/week7/account">หน้าบัญชี</a>
	</nav>
</header>

<main>
	{@render children()}
</main>