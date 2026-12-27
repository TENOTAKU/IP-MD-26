<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let isLoggedIn = $state(false);
</script>

<h1>รายการทรัพยากร Week 7</h1>

<section>
	<p>สถานะ: {isLoggedIn ? 'เข้าสู่ระบบแล้ว (ตัวอย่าง)' : 'ยังไม่ได้เข้าสู่ระบบ'}</p>
	{#if isLoggedIn}
		<button type="button" onclick={() => (isLoggedIn = false)}>ออกจากระบบตัวอย่าง</button>
	{:else}
		<button type="button" onclick={() => (isLoggedIn = true)}>เข้าสู่ระบบตัวอย่าง</button>
	{/if}
</section>

<section>
	<h2>รายการข้อมูล</h2>
	{#if data.status === 'ok'}
		<ul>
			{#each data.resources as item (item.id)}
				<li>
					<strong>{item.name}</strong> ({item.code}) — {item.isActive ? 'พร้อมใช้งาน' : 'ไม่พร้อมใช้งาน'}
				</li>
			{/each}
		</ul>
	{:else}
		<p>{data.message}</p>
	{/if}
</section>