# Week 8 — Checkpoint record
- ผู้เรียน: เท็น เลขที่ 23
- Branch: week8-microservice
- สภาพแวดล้อม: Bun v1.4.5 บน Windows (Git Bash / MINGW64)
- คำสั่ง:
  - `bun test test/orders.test.ts`
  - `bun run check`
- ผลจริง:
  - `bun test test/orders.test.ts`: 9 pass, 0 fail, 37 expect() calls (รันจบใน 242.00ms)
  - `bun run check`: 31 pass, 0 fail (ครอบคลุม `auth.test.ts`, `catalog.test.ts`, `health.test.ts`, `orders.test.ts`, `week2-product.test.ts`, และ `schema.test.ts`)
- จำนวน tests: 31 | ผ่าน: 31 | ไม่ผ่าน: 0[cite: 3, 5]

## กรณีที่ตรวจ
| กรณี | ข้อมูลเข้า | ผลที่คาด | ผลจริง | ผ่าน/ไม่ผ่าน |
|---|---|---|---|---|
| ผู้ใช้อื่นยกเลิกคำสั่งซื้อ | B (`buyer-b`) ขอให้ยกเลิก order ของ A (`buyer-a`) ที่ pending | ปฏิเสธและสถานะไม่เปลี่ยน | คืนค่า `order_not_found` และสถานะคำสั่งซื้อในฐานข้อมูลยังเป็น `pending` (`denies cancellation by another actor without changing status`) | ผ่าน |
| สร้างคำสั่งซื้อสำเร็จ (ขอบ 1 และ 5) | สั่ง `pen-01` จำนวน 1 และ 5 ชิ้น | สร้าง order สถานะ `pending` และ item พร้อม snapshot ราคา | คืนค่า `created` บันทึกครบทั้ง `orders` และ `order_items` (`creates order and item for valid quantity boundaries (1 and 5)`) | ผ่าน |
| จำนวนสินค้าไม่ถูกต้อง | สั่ง `pen-01` จำนวน 0, 6, -1, 1.5 | ปฏิเสธและไม่บันทึกข้อมูล | คืนค่า `invalid_input` ไม่มีแถวใหม่ใน `orders` และ `order_items` (`rejects invalid quantities (0, 6, -1, 1.5) without saving anything`) | ผ่าน |
| ไม่พบสินค้า | สั่ง `missing-item` จำนวน 2 ชิ้น | ปฏิเสธและไม่เหลือ order ค้าง | คืนค่า `product_not_found` ไม่มีแถวใหม่ในฐานข้อมูล (`returns product_not_found and leaves no order when product does not exist`) | ผ่าน |
| ราคาไม่เปลี่ยนตาม catalog (Price Snapshot) | เปลี่ยนราคา `pen-01` หลังสั่งซื้อจาก 12,900 เป็น 14,900 | คำสั่งซื้อเดิมยังเก็บราคา 12,900 และชื่อเดิม | `order_items` ยังเก็บ `Blue Gel Pen` และ `unitPriceCents = 12900` (`preserves price and name snapshot after product catalog changes`) | ผ่าน |
| ไม่เชื่อข้อมูลราคา/เจ้าของจาก client | ส่ง `priceCents: 1` และ `ownerId: "victim-b"` แนบมาใน input | ใช้ราคาจาก DB และใช้ `actorId` เป็นเจ้าของ | บันทึก `ownerId = "buyer-a"` และ `unitPriceCents = 12900` (`ignores spoofed priceCents or ownerId in input`) | ผ่าน |
| Rollback เมื่อบันทึกไม่สำเร็จ | จำลองให้การ insert ลง `order_items` ล้มเหลวด้วย trigger | ย้อนกลับ transaction และไม่เหลือ order ค้าง | Throw error และจำนวนแถวใน `orders` และ `order_items` เป็น 0 (`rolls back order insert when order_items insert fails`) | ผ่าน |
| เจ้าของยกเลิกคำสั่งซื้อที่ pending | `buyer-a` ยกเลิก order ของตนเองที่มีสถานะ `pending` | ยกเลิกสำเร็จและสถานะเป็น `cancelled` | คืนค่า `cancelled` และสถานะในฐานข้อมูลเปลี่ยนเป็น `cancelled` (`allows owner to cancel a pending order`) | ผ่าน |
| ยกเลิกสถานะ confirmed หรือ cancelled | `buyer-a` ยกเลิก order ที่เป็น `confirmed` หรือ `cancelled` แล้ว | ปฏิเสธและสถานะไม่เปลี่ยน | คืนค่า `invalid_transition` (`rejects cancelling confirmed or already cancelled orders`) | ผ่าน |[cite: 3]

## ข้อจำกัด
ผลตรวจครอบคลุม service และฐานข้อมูลด้วยข้อมูลจำลอง ยังไม่ยืนยัน API หรือการเข้าสู่ระบบจริง[cite: 1]