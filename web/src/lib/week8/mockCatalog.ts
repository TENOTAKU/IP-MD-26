export interface MockProduct {
	productId: string;
	name: string;
	unitPrice: number;
	unit: string;
}

export const MOCK_CATALOG: MockProduct[] = [
	{
		productId: 'notebook-01',
		name: 'สมุด',
		unitPrice: 129,
		unit: 'เล่ม'
	},
	{
		productId: 'pen-01',
		name: 'ปากกาหมึกเจล',
		unitPrice: 35,
		unit: 'ด้าม'
	},
	{
		productId: 'bag-01',
		name: 'กระเป๋าผ้า',
		unitPrice: 249,
		unit: 'ใบ'
	}
];

export function findProductById(productId: string): MockProduct | undefined {
	return MOCK_CATALOG.find((item) => item.productId === productId);
}