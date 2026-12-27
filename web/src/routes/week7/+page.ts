import type { PageLoad } from './$types';
import { isResourceList, type Resource } from '../../lib/week7/resource';

export type Week7LoadResult =
	| { status: 'ok'; resources: Resource[] }
	| { status: 'empty'; resources: []; message: string }
	| { status: 'error'; resources: []; message: string };

export const load: PageLoad = async ({ fetch }): Promise<Week7LoadResult> => {
	try {
		const response = await fetch('/week7/resources.json');

		if (!response.ok) {
			return {
				status: 'error',
				resources: [],
				message: `โหลดข้อมูลไม่สำเร็จ (HTTP ${response.status})`
			};
		}

		const data: unknown = await response.json();

		if (!isResourceList(data)) {
			return {
				status: 'error',
				resources: [],
				message: 'ข้อมูลที่โหลดมามีรูปแบบไม่ถูกต้อง'
			};
		}

		if (data.length === 0) {
			return {
				status: 'empty',
				resources: [],
				message: 'ไม่พบ resources ใน mock'
			};
		}

		return {
			status: 'ok',
			resources: data
		};
	} catch {
		return {
			status: 'error',
			resources: [],
			message: 'ไม่สามารถโหลดข้อมูลตัวอย่างได้ (network error)'
		};
	}
};