import { expect, test } from '@playwright/test';

test.describe('Week 7 — Routing, Layout, Data Loading and Login State', () => {
	test('แสดงเมนู รายการข้อมูล สถานะเริ่มต้น ปุ่ม login/logout และเปิด /week7/account โดยตรงได้', async ({
		page
	}) => {
		await page.goto('/week7');

		// ตรวจเมนูร่วม
		await expect(page.getByRole('link', { name: /หน้าทรัพยากร/ })).toBeVisible();
		await expect(page.getByRole('link', { name: /หน้าบัญชี/ })).toBeVisible();

		// ตรวจรายการข้อมูลตัวอย่าง
		await expect(page.getByText(/USB-C Adapter/)).toBeVisible();
		await expect(page.getByText(/Wireless Keyboard/)).toBeVisible();

		// ตรวจสถานะเริ่มต้น และทดสอบปุ่ม login/logout
		await expect(page.getByText(/ยังไม่ได้เข้าสู่ระบบ/)).toBeVisible();
		await page.getByRole('button', { name: /เข้าสู่ระบบตัวอย่าง/ }).click();
		await expect(page.getByText(/เข้าสู่ระบบแล้ว/)).toBeVisible();

		await page.getByRole('button', { name: /ออกจากระบบตัวอย่าง/ }).click();
		await expect(page.getByText(/ยังไม่ได้เข้าสู่ระบบ/)).toBeVisible();

		// เปิด /week7/account โดยตรงแม้ยังไม่เข้าสู่ระบบ
		await page.goto('/week7/account');
		await expect(page.getByRole('heading', { name: /หน้าบัญชีผู้ใช้/ })).toBeVisible();
		await expect(page.getByText(/แม้ยังไม่ได้กดเข้าสู่ระบบ/)).toBeVisible();
	});

	test('จำลองกรณีข้อมูลว่าง ([])', async ({ page }) => {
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

	test('จำลองกรณี HTTP error (500)', async ({ page }) => {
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

	test('จำลองกรณี Network error', async ({ page }) => {
		await page.route('**/week7/resources.json', async (route) => {
			await route.abort('failed');
		});

		await page.goto('/week7/account');
		await page.getByRole('link', { name: /หน้าทรัพยากร/ }).click();
		await expect(page.getByText(/network error/i)).toBeVisible();
	});

	test('จำลองกรณีข้อมูลรูปแบบไม่ถูกต้อง', async ({ page }) => {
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
});