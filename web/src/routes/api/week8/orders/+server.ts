import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { findProductById } from '../../../../lib/week8/mockCatalog';

export const POST: RequestHandler = async ({ request }) => {
	let body: unknown;

	try {
		body = await request.json();
	} catch {
		return json(
			{
				error: 'INVALID_JSON',
				message: 'ข้อมูลที่ส่งมาไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่'
			},
			{ status: 422 }
		);
	}

	const payload = body as { productId?: unknown; quantity?: unknown };
	const productId = typeof payload?.productId === 'string' ? payload.productId.trim() : '';
	const quantity = payload?.quantity;

	// ตรวจสินค้าว่ามีอยู่ใน mock catalog หรือไม่
	const product = findProductById(productId);
	if (!product) {
		return json(
			{
				error: 'UNKNOWN_PRODUCT',
				message: 'ข้อมูลสินค้าหรือจำนวนไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่'
			},
			{ status: 422 }
		);
	}

	// ตรวจจำนวนต้องเป็นจำนวนเต็ม 1–99
	if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
		return json(
			{
				error: 'INVALID_QUANTITY',
				message: 'กรุณาระบุจำนวนเป็นจำนวนเต็มตั้งแต่ 1 ถึง 99'
			},
			{ status: 422 }
		);
	}

	const totalPrice = product.unitPrice * quantity;
	const orderId = `ORD-W8-${Date.now().toString().slice(-4)}`;

	return json(
		{
			orderId,
			orderStatus: 'CREATED',
			item: {
				productId: product.productId,
				name: product.name,
				unitPrice: product.unitPrice,
				unit: product.unit,
				quantity
			},
			totalPrice
		},
		{ status: 201 }
	);
};