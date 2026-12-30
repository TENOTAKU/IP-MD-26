# Week 8 Checkpoint Record

- ชื่อผู้เรียน: เท็น 23
- Branch:  `week8-web`
- สภาพแวดล้อม: Local development (Windows / Git Bash / Bun / Playwright Chromium)
- วันที่ตรวจ: 30 ธันวาคม 2026

## คำสั่งและผลที่รันจริง
- คำสั่ง:
  - `bun run test:e2e -- e2e/week8-order-flow.spec.ts` (รันในโฟลเดอร์ `web/`)
  - `bunx eslint src/routes/week8/+page.svelte src/routes/api/week8/orders/+server.ts src/lib/week8/mockCatalog.ts`
- Output จริง:
  - Playwright: `6 passed (3.4s)` (ผ่านครบทั้ง 6/6 tests ของ Week 8)
  - ESLint (เฉพาะไฟล์ Week 8): ผ่าน 0 errors, 0 warnings

## ผลการทดสอบ
| กรณี | ผลที่คาด | ผลที่ตรวจจริง | สถานะ |
| --- | --- | --- | --- |
| ข้อมูลถูกต้อง + Pending UI + สรุปคำสั่งซื้อ | ระหว่างรอแสดง `"กำลังส่งคำสั่งซื้อ…"`, ปิดปุ่มส่งชั่วคราว, ส่ง request ครั้งเดียว; เมื่อสำเร็จ (`201`) แสดงสรุปสมุด 2 เล่ม ยอดรวม 258 บาท (`CREATED`) | ผ่านตามคาด (1.2s) | ผ่าน |
| จำนวนผิดใน browser (`""`, `0`, `100`, `1.5`) | แสดงข้อความแจ้งเตือน `"กรุณาระบุจำนวน..."` และไม่ส่ง POST request (`requestCount === 0`) | ผ่านตามคาด (520ms) | ผ่าน |
| ส่งข้อมูลผิดถึง Web mock โดยตรง | mock endpoint ตรวจซ้ำฝั่ง server และตอบกลับ `HTTP 422` ทั้งกรณีสินค้าไม่รู้จักและจำนวน `0` | ผ่านตามคาด (23ms) | ผ่าน |
| HTTP 500 Server Error | แสดง `"เกิดข้อผิดพลาดจากเซิร์ฟเวอร์"`, เก็บค่าสินค้า (`notebook-01`) และจำนวน (`3`) ไว้, ปุ่มส่งกลับมาเปิดใช้งานได้ | ผ่านตามคาด (259ms) | ผ่าน |
| Network Error (`route.abort()`) | แสดง `"ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้"`, เก็บค่าฟอร์ม (`notebook-01`, `2`) ไว้, ปุ่มส่งกลับมาเปิดให้ลองใหม่ได้ | ผ่านตามคาด (238ms) | ผ่าน |
| ขอบเขตจำนวน `1` และ `99` | จำนวน `1` ได้ยอดรวม `129 บาท`; จำนวน `99` ได้ยอดรวม `12771 บาท` | ผ่านตามคาด (310ms) | ผ่าน |

## ตรวจความเข้าใจรายบุคคล
- กรณีสำเร็จ พร้อมชี้ code/test: ใน `web/src/routes/week8/+page.svelte` ฟังก์ชัน `handleSubmit` จะตั้ง `status = 'submitting'` ก่อนเรียก `fetch('/api/week8/orders')` เมื่อได้ `201` จะตั้ง `status = 'success'` และแสดงสรุปจาก response โดยทดสอบผ่านใน `week8-order-flow.spec.ts` (test ข้อ 1 และข้อ 6)
- กรณีผิดพลาด พร้อมชี้ code/test:
  - Client-side validation (`validateQuantity` ใน `+page.svelte`) บล็อกค่าผิดก่อนส่ง request (test ข้อ 2)
  - Server-side validation ใน `web/src/routes/api/week8/orders/+server.ts` คืน `HTTP 422` เมื่อยิงข้อมูลผิดตรงถึง mock (test ข้อ 3)
  - `response.status >= 500` และบล็อก `catch` (Network Error) จะไม่ล้างค่า `productId`/`quantityInput` และเปิดปุ่มส่งคืนเสมอ (test ข้อ 4 และข้อ 5)
- Feedback และสิ่งที่ต้องตรวจซ้ำ:
  - เพิ่ม `/* global SubmitEvent, fetch */` ใน `web/src/routes/week8/+page.svelte` และ `/* global document, fetch */` ใน `web/src/routes/week5/+page.svelte` เพื่อแก้ ESLint `no-undef`
  - ตรวจสอบ `git status --short` และ `git diff --check` จาก repository root ก่อนส่งงาน (รวมถึงตัดสินใจว่าจะคงหรือคืนค่าไฟล์ `web/e2e/week3-layout.spec.ts` ของ Week 3)

## ข้อจำกัด
- เป็นการทดสอบหน้าเว็บ `/week8` ร่วมกับ **Web mock endpoint** (`POST /api/week8/orders`) เท่านั้น ยังไม่ใช่การเชื่อมต่อ Microservice จริง และไม่มีการบันทึกคำสั่งซื้อถาวร (persistence ข้อมูลจะหายเมื่อ reload หน้าเว็บ)