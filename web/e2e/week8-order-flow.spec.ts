import { expect, test } from '@playwright/test';

const WEEK8_URL = '/week8';
const ORDERS_API = '/api/week8/orders';

test.describe('Week 8 order form flow', () => {
	test('submits valid order and shows summary', async ({
		page
	}) => {
		let requestCount = 0;

		await page.route(`**${ORDERS_API}`, async (route) => {
			requestCount += 1;
			await new Promise((resolve) => setTimeout(resolve, 400));
			await route.continue();
		});

		await page.goto(WEEK8_URL);

		await page.getByLabel('สินค้า').selectOption('notebook-01');
		await page.getByLabel('จำนวน').fill('2');

		const submitButton = page.getByRole('button', { name: /ส่งคำสั่งซื้อ|กำลังส่งคำสั่งซื้อ/ });
		await submitButton.click();

		// ตรวจ pending UI ระหว่างรอ response
		await expect(page.getByRole('status')).toContainText('กำลังส่งคำสั่งซื้อ…');
		await expect(submitButton).toBeDisabled();

		// พยายามกดซ้ำขณะกำลังส่งต้องไม่ส่ง request เพิ่ม
		await submitButton.click({ force: true });

		// ตรวจผลสำเร็จจาก Web mock response
		await expect(page.getByRole('status')).toContainText('สั่งซื้อสำเร็จ: สมุด จำนวน 2 เล่ม ยอดรวม 258 บาท');
		await expect(page.getByRole('status')).toContainText('CREATED');
		await expect(submitButton).toBeEnabled();
		expect(requestCount).toBe(1);
	});

	test('blocks invalid quantities in browser without sending request', async ({ page }) => {
		let requestCount = 0;
		page.on('request', (request) => {
			if (request.url().includes(ORDERS_API) && request.method() === 'POST') {
				requestCount += 1;
			}
		});

		await page.goto(WEEK8_URL);

		const quantityInput = page.getByLabel('จำนวน');
		const submitButton = page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' });

		for (const invalidValue of ['', '0', '100', '1.5']) {
			await quantityInput.fill(invalidValue);
			await submitButton.click();
			await expect(page.getByRole('status')).toContainText('กรุณาระบุจำนวน');
			expect(requestCount).toBe(0);
		}
	});

	test('returns HTTP 422 when invalid payload is sent directly to Web mock', async ({ request }) => {
		const unknownProductRes = await request.post(ORDERS_API, {
			data: { productId: 'unknown-item', quantity: 2 }
		});
		expect(unknownProductRes.status()).toBe(422);

		const invalidQtyRes = await request.post(ORDERS_API, {
			data: { productId: 'notebook-01', quantity: 0 }
		});
		expect(invalidQtyRes.status()).toBe(422);
	});

	test('shows server error on HTTP 500 and preserves form values', async ({ page }) => {
		await page.route(`**${ORDERS_API}`, async (route) => {
			await route.fulfill({
				status: 500,
				contentType: 'application/json',
				body: JSON.stringify({ error: 'INTERNAL_ERROR' })
			});
		});

		await page.goto(WEEK8_URL);

		await page.getByLabel('สินค้า').selectOption('notebook-01');
		await page.getByLabel('จำนวน').fill('3');
		await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

		await expect(page.getByRole('status')).toContainText('เกิดข้อผิดพลาดจากเซิร์ฟเวอร์');
		await expect(page.getByLabel('สินค้า')).toHaveValue('notebook-01');
		await expect(page.getByLabel('จำนวน')).toHaveValue('3');
		await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
	});

	test('shows network error when request is aborted and allows retry', async ({ page }) => {
		await page.route(`**${ORDERS_API}`, async (route) => {
			await route.abort();
		});

		await page.goto(WEEK8_URL);

		await page.getByLabel('สินค้า').selectOption('notebook-01');
		await page.getByLabel('จำนวน').fill('2');
		await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

	    await expect(page.getByRole('status')).toContainText('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
		await expect(page.getByLabel('สินค้า')).toHaveValue('notebook-01');
		await expect(page.getByLabel('จำนวน')).toHaveValue('2');
		await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
	});
});
	test('accepts boundary quantities 1 and 99', async ({ page }) => {
		await page.goto(WEEK8_URL);
		const quantityInput = page.getByLabel('จำนวน');
		const submitButton = page.getByRole('button', { name: /ส่งคำสั่งซื้อ|กำลังส่งคำสั่งซื้อ/ });

		await page.getByLabel('สินค้า').selectOption('notebook-01');

		await quantityInput.fill('1');
		await submitButton.click();
		await expect(page.getByRole('status')).toContainText('จำนวน 1 เล่ม ยอดรวม 129 บาท');

		await quantityInput.fill('99');
		await submitButton.click();
		await expect(page.getByRole('status')).toContainText('จำนวน 99 เล่ม ยอดรวม 12771 บาท');
});