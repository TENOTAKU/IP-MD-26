# Week 8 Checkpoint Record

- ชื่อผู้เรียน: เท็น 23
- Branch: `week8-web` 
- สภาพแวดล้อม: Windows / Git Bash / Bun / SvelteKit / Playwright (Chromium)
- วันที่ตรวจ: 30 ธันวาคม 2026

## คำสั่งและผลที่รันจริง
- คำสั่ง:
  1. `bunx svelte-kit sync` (โฟลเดอร์ `web/`)
  2. `bunx eslint src/routes/week8/+page.svelte src/routes/api/week8/orders/+server.ts src/lib/week8/mockCatalog.ts` (โฟลเดอร์ `web/`)
  3. `bun run test:e2e -- e2e/week8-order-flow.spec.ts` (โฟลเดอร์ `web/`)
- Output จริง:
  - `svelte-kit sync`: ผ่าน สร้าง `./$types` สำหรับ route ใหม่เรียบร้อย
  - `eslint`: ผ่าน (0 errors, 0 warnings)
  - `test:e2e`: `6 passed (3.4s)`

## ผลการทดสอบ
| กรณี | ผลที่คาด | ผลที่ตรวจจริง | สถานะ |
| --- | --- | --- | --- |
| 1. ส่งข้อมูลถูกต้อง + Pending UI + สรุปคำสั่งซื้อ | แสดง `"กำลังส่งคำสั่งซื้อ…"`, ปิดปุ่มส่งชั่วคราว, ส่ง request ครั้งเดียว, ได้ HTTP `201` และแสดงสรุปสมุด 2 เล่ม ยอดรวม 258 บาท (`CREATED`) | ผ่าน — แสดง pending state และปิดปุ่มส่งถูกต้อง ส่ง request ครั้งเดียว และแสดงสรุปยอดรวม 258 บาท (`1.2s`) | ผ่าน |
| 2. จำนวนไม่ถูกต้องใน browser (`""`, `0`, `100`, `1.5`) | แจ้งเตือน `"กรุณาระบุจำนวน..."`, เก็บค่าไว้ให้แก้ไข และไม่ส่ง POST request ออกไป | ผ่าน — แจ้งเตือนครบทั้ง 4 ค่า และไม่มี POST request ถูกส่งออกไปยัง `/api/week8/orders` (`520ms`) | ผ่าน |
| 3. ส่งข้อมูลผิดถึง Web mock โดยตรง | mock ตรวจซ้ำฝั่ง server และตอบกลับ HTTP `422` ทั้งกรณีสินค้าไม่รู้จักและจำนวนผิด | ผ่าน — endpoint ตอบกลับ HTTP `422` ทั้งสองกรณี (`23ms`) | ผ่าน |
| 4. Server Error (HTTP 500) | แสดง `"เกิดข้อผิดพลาดจากเซิร์ฟเวอร์"`, เก็บค่าฟอร์ม (`notebook-01`, `3`) และเปิดปุ่มส่งกลับมาใช้งานได้ | ผ่าน — แสดงข้อความแจ้ง error ถูกต้อง ค่าฟอร์มอยู่ครบ และปุ่มส่งกลับมา enabled (`259ms`) | ผ่าน |
| 5. Network Error (`route.abort()`) | แสดง `"ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้"`, เก็บค่าฟอร์ม (`notebook-01`, `2`) และเปิดปุ่มส่งให้ลองใหม่ได้ | ผ่าน — แสดงข้อความแจ้งเชื่อมต่อไม่ได้ ค่าฟอร์มอยู่ครบ และปุ่มส่งกลับมา enabled (`238ms`) | ผ่าน |
| 6. ค่าขอบเขตล่างและบน (`1` และ `99`) | ส่งสำเร็จทั้งคู่ จำนวน `1` ยอดรวม 129 บาท และจำนวน `99` ยอดรวม 12,771 บาท | ผ่าน — แสดงสรุปถูกต้องทั้ง `จำนวน 1 เล่ม ยอดรวม 129 บาท` และ `จำนวน 99 เล่ม ยอดรวม 12771 บาท` (`310ms`) | ผ่าน |

## ตรวจความเข้าใจรายบุคคล
- กรณีสำเร็จ พร้อมชี้ code/test:
  - **Code:** ใน `web/src/routes/week8/+page.svelte` ฟังก์ชัน `handleSubmit` ผ่าน `validateQuantity` แล้วตั้ง `status = 'submitting'` เพื่อปิดปุ่มส่งและแสดงข้อความกำลังส่ง จากนั้นเรียก `fetch('/api/week8/orders', { method: 'POST', ... })` เมื่อ `web/src/routes/api/week8/orders/+server.ts` ค้นหาสินค้าจาก `MOCK_CATALOG` ใน `web/src/lib/week8/mockCatalog.ts` และตอบ `201` พร้อมคำนวณ `totalPrice` ฝั่ง server หน้าเว็บจะอัปเดต `status = 'success'` และแสดงสรุปคำสั่งซื้อ
  - **Test:** `web/e2e/week8-order-flow.spec.ts` ข้อที่ 1 (`submits valid order, shows pending state, and renders summary from mock response`) และข้อที่ 6 (`accepts boundary quantities 1 and 99`)
- กรณีผิดพลาด พร้อมชี้ code/test:
  - **Code:** ฝั่ง browser ตรวจด้วย `validateQuantity` ใน `+page.svelte` ก่อนเรียก `fetch` เพื่อกัน request ที่ไม่จำเป็น; ฝั่ง server ตรวจซ้ำใน `+server.ts` เพื่อคืน HTTP `422` เมื่อข้อมูลถูกยิงตรงเข้ามา; กรณี HTTP `500` หรือไม่มี response (`catch` ใน `try/catch`) จะตั้ง `status = 'error'` และคงค่า `productId`/`quantityInput` ไว้ให้ผู้ใช้แก้ไขหรือกดลองใหม่ได้
  - **Test:** `web/e2e/week8-order-flow.spec.ts` ข้อที่ 2 (ไม่ส่ง request), ข้อที่ 3 (`422`), ข้อที่ 4 (`500`), และข้อที่ 5 (`route.abort()`)
- Feedback และสิ่งที่ต้องตรวจซ้ำ:
  - เพิ่ม `/* global SubmitEvent, fetch */` ใน `web/src/routes/week8/+page.svelte` และเปลี่ยน import `mockCatalog` เป็น relative path `../../lib/week8/mockCatalog` รวมถึงเพิ่ม `/* global document, fetch */` ใน `web/src/routes/week5/+page.svelte` เพื่อให้ ESLint ผ่าน
  - ตรวจสอบ `git status --short` และ `git diff --check` จาก repository root ก่อนส่งงาน และเช็กไฟล์เก่า `web/e2e/week3-layout.spec.ts` แยกต่างหากหากต้องการรันเทสต์รวมทั้งโปรเจกต์

## ข้อจำกัด
- ทดสอบเฉพาะหน้าฟอร์ม `/week8` ร่วมกับ **Web mock endpoint** (`POST /api/week8/orders`) เท่านั้น ยังไม่ใช่การเชื่อมต่อ Microservice จริง และไม่มีการบันทึกข้อมูลถาวร (persistence ข้อมูลหายเมื่อ reload)