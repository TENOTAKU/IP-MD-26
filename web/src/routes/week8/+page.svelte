<script lang="ts">
	/* global SubmitEvent, fetch */
	import { MOCK_CATALOG } from '../../lib/week8/mockCatalog';

	type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

	interface OrderSuccessResponse {
		orderId: string;
		orderStatus: string;
		item: {
			productId: string;
			name: string;
			unitPrice: number;
			unit: string;
			quantity: number;
		};
		totalPrice: number;
	}

	let productId = $state(MOCK_CATALOG[0].productId);
	let quantityInput = $state('1');
	let status = $state<FormStatus>('idle');
	let message = $state('');
	let orderResult = $state<OrderSuccessResponse | null>(null);

	let isSubmitting = $derived(status === 'submitting');

	function validateQuantity(raw: string): { valid: true; value: number } | { valid: false; error: string } {
		const trimmed = String(raw ?? '').trim();
		if (trimmed === '') {
			return { valid: false, error: 'กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99' };
		}

		const parsed = Number(trimmed);
		if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
			return { valid: false, error: 'กรุณาระบุจำนวนเป็นจำนวนเต็มตั้งแต่ 1 ถึง 99' };
		}

		if (parsed < 1 || parsed > 99) {
			return { valid: false, error: 'กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99' };
		}

		return { valid: true, value: parsed };
	}

	async function handleSubmit(event?: SubmitEvent) {
		event?.preventDefault();

		if (isSubmitting) return;

		// Client-side validation ก่อนส่ง request
		const checked = validateQuantity(quantityInput);
		if (!checked.valid) {
			status = 'error';
			orderResult = null;
			message = checked.error;
			return;
		}

		status = 'submitting';
		orderResult = null;
		message = 'กำลังส่งคำสั่งซื้อ…';

		try {
			const response = await fetch('/api/week8/orders', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					productId,
					quantity: checked.value
				})
			});

			if (response.status === 201) {
				const data = (await response.json()) as OrderSuccessResponse;
				status = 'success';
				orderResult = data;
				message = `สั่งซื้อสำเร็จ: ${data.item.name} จำนวน ${data.item.quantity} ${data.item.unit} ยอดรวม ${data.totalPrice} บาท`;
				return;
			}

			if (response.status === 422) {
				const errorBody = await response.json().catch(() => null);
				status = 'error';
				orderResult = null;
				message =
					errorBody?.message ?? 'ข้อมูลสินค้าหรือจำนวนไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่';
				return;
			}

			if (response.status >= 500) {
				status = 'error';
				orderResult = null;
				message = 'เกิดข้อผิดพลาดจากเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง';
				return;
			}

			status = 'error';
			orderResult = null;
			message = `เกิดข้อผิดพลาด (HTTP ${response.status}) กรุณาลองใหม่อีกครั้ง`;
		} catch {
			// Network error (ไม่มี HTTP response)
			status = 'error';
			orderResult = null;
			message = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
		}
	}
</script>

<main class="container">
	<h1>แบบฟอร์มสั่งซื้อสินค้า (Week 8)</h1>
	<p class="subtitle">เลือกสินค้า 1 รายการและระบุจำนวน 1–99 (ข้อมูลจำลอง ไม่บันทึกลงฐานข้อมูล)</p>

	<form onsubmit={handleSubmit} novalidate>
		<div class="field">
			<label for="product-select">สินค้า</label>
			<select id="product-select" name="productId" bind:value={productId} disabled={isSubmitting}>
				{#each MOCK_CATALOG as product (product.productId)}
					<option value={product.productId}>
						{product.name} ({product.unitPrice} บาท/{product.unit})
					</option>
				{/each}
			</select>
		</div>

		<div class="field">
			<label for="quantity-input">จำนวน</label>
			<input
				id="quantity-input"
				name="quantity"
				type="number"
				min="1"
				max="99"
				step="1"
				bind:value={quantityInput}
				disabled={isSubmitting}
				aria-describedby="quantity-hint"
			/>
			<small id="quantity-hint">ระบุจำนวนเต็มตั้งแต่ 1 ถึง 99</small>
		</div>

		<button type="submit" disabled={isSubmitting}>
			{isSubmitting ? 'กำลังส่งคำสั่งซื้อ…' : 'ส่งคำสั่งซื้อ'}
		</button>
	</form>

	<section
		class="feedback {status}"
		role="status"
		aria-live="polite"
		aria-atomic="true"
	>
		{#if status === 'submitting'}
			<p><strong>สถานะ:</strong> {message}</p>
		{:else if status === 'success' && orderResult}
			<p><strong>สำเร็จ:</strong> {message}</p>
			<dl class="summary">
				<div>
					<dt>เลขคำสั่งซื้อ</dt>
					<dd>{orderResult.orderId}</dd>
				</div>
				<div>
					<dt>สถานะคำสั่งซื้อ</dt>
					<dd>{orderResult.orderStatus}</dd>
				</div>
				<div>
					<dt>สินค้า</dt>
					<dd>{orderResult.item.name}</dd>
				</div>
				<div>
					<dt>ราคาต่อหน่วย</dt>
					<dd>{orderResult.item.unitPrice} บาท/{orderResult.item.unit}</dd>
				</div>
				<div>
					<dt>จำนวน</dt>
					<dd>{orderResult.item.quantity} {orderResult.item.unit}</dd>
				</div>
				<div>
					<dt>ยอดรวม</dt>
					<dd>{orderResult.totalPrice} บาท</dd>
				</div>
			</dl>
		{:else if status === 'error'}
			<p><strong>ข้อผิดพลาด:</strong> {message}</p>
		{/if}
	</section>
</main>

<style>
	.container {
		max-width: 32rem;
		margin: 2rem auto;
		padding: 1.5rem;
		font-family: system-ui, sans-serif;
	}

	.subtitle {
		color: #4b5563;
		margin-bottom: 1.5rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin-bottom: 1rem;
	}

	label {
		font-weight: 600;
	}

	select,
	input {
		padding: 0.5rem 0.75rem;
		font-size: 1rem;
		border: 1px solid #d1d5db;
		border-radius: 0.375rem;
	}

	small {
		color: #6b7280;
	}

	button {
		width: 100%;
		padding: 0.65rem 1rem;
		font-size: 1rem;
		font-weight: 600;
		color: #ffffff;
		background-color: #2563eb;
		border: none;
		border-radius: 0.375rem;
		cursor: pointer;
	}

	button:disabled {
		background-color: #9ca3af;
		cursor: not-allowed;
	}

	.feedback {
		margin-top: 1.5rem;
		padding: 1rem;
		border-radius: 0.375rem;
		min-height: 1.5rem;
	}

	.feedback.submitting {
		background-color: #eff6ff;
		border: 1px solid #93c5fd;
		color: #1e40af;
	}

	.feedback.success {
		background-color: #f0fdf4;
		border: 1px solid #86efac;
		color: #166534;
	}

	.feedback.error {
		background-color: #fef2f2;
		border: 1px solid #fca5a5;
		color: #991b1b;
	}

	.summary {
		margin: 0.75rem 0 0;
		display: grid;
		gap: 0.35rem;
	}

	.summary > div {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}

	dt {
		font-weight: 600;
	}

	dd {
		margin: 0;
	}
</style>