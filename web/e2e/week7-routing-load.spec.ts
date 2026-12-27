import { expect, test } from '@playwright/test';

test('loads layout and resources from the Web mock', async ({ page }) => {
	await page.goto('/week7');

	await expect(page.getByRole('link', { name: /หน้าทรัพยากร/ })).toBeVisible();
	await expect(page.getByRole('link', { name: /หน้าบัญชี/ })).toBeVisible();
	await expect(page.getByText(/USB-C Adapter/)).toBeVisible();
	await expect(page.getByText(/Wireless Keyboard/)).toBeVisible();
	await expect(page.getByText(/ยังไม่ได้เข้าสู่ระบบ/)).toBeVisible();
});

test('demo login changes UI state and can sign out', async ({ page }) => {
	await page.goto('/week7');

	await page.getByRole('button', { name: /เข้าสู่ระบบตัวอย่าง/ }).click();
	await expect(page.getByText(/เข้าสู่ระบบแล้ว/)).toBeVisible();

	await page.getByRole('button', { name: /ออกจากระบบตัวอย่าง/ }).click();
	await expect(page.getByText(/ยังไม่ได้เข้าสู่ระบบ/)).toBeVisible();
});

test('account preview is directly accessible and not protected', async ({ page }) => {
	await page.goto('/week7/account');

	await expect(page.getByRole('heading', { name: /หน้าบัญชีผู้ใช้/ })).toBeVisible();
	await expect(page.getByText(/แม้ยังไม่ได้กดเข้าสู่ระบบ/)).toBeVisible();
});

test('shows empty state from an empty fixture on client navigation', async ({ page }) => {
	await page.route('**/week7/resources.json', async (route) => {
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify([])
		});
	});

	await page.goto('/week7/account');
	await page.getByRole('link', { name: /หน้าทรัพยากร/ }).click();
	await expect(page.getByText(/ไม่พบ resources ใน mock/)).toBeVisible();
});

test('shows an HTTP error for a missing fixture response', async ({ page }) => {
	await page.route('**/week7/resources.json', async (route) => {
		await route.fulfill({
			status: 500,
			contentType: 'text/plain',
			body: 'Internal Server Error'
		});
	});

	await page.goto('/week7/account');
	await page.getByRole('link', { name: /หน้าทรัพยากร/ }).click();
	await expect(page.getByText(/HTTP 500/)).toBeVisible();
});

test('shows a network error when the fixture request is aborted', async ({ page }) => {
	await page.route('**/week7/resources.json', async (route) => {
		await route.abort('failed');
	});

	await page.goto('/week7/account');
	await page.getByRole('link', { name: /หน้าทรัพยากร/ }).click();
	await expect(page.getByText(/network error/i)).toBeVisible();
});

test('rejects JSON with the wrong shape', async ({ page }) => {
	await page.route('**/week7/resources.json', async (route) => {
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify([{ id: 123, wrongField: true }])
		});
	});

	await page.goto('/week7/account');
	await page.getByRole('link', { name: /หน้าทรัพยากร/ }).click();
	await expect(page.getByText(/รูปแบบไม่ถูกต้อง/)).toBeVisible();
});

test('shows empty state', async ({ page }) => {
	await page.goto('/week7/account');
	await page.route('**/week7/resources.json', async (route) => {
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify([])
		});
	});

	await page.getByRole('link', { name: /หน้าทรัพยากร/ }).click();
	await expect(page.getByText(/ไม่พบ resources ใน mock/)).toBeVisible();
});