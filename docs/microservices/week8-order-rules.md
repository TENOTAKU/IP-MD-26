# Week 8 — Order Rules & Test Cases (`week8-order-rules.md`)


## ขอบเขตและข้อกำหนดหลัก
- สินค้า 1 ชนิดต่อ 1 คำสั่งซื้อ (ยังไม่รวมระบบชำระเงิน, การจองสต็อก, อีเมล, public endpoint หรือการเชื่อมต่อ Web)
- `ownerId` มาจาก `actorId` ที่ระบบยืนยันตัวตนแล้วเท่านั้น (ไม่รับจาก client)
- `productNameSnapshot` และ `unitPriceCents` อ่านจากตาราง `products` ในฐานข้อมูล ณ เวลาสั่งซื้อเท่านั้น (ไม่รับจาก client)
- จำนวนสินค้า (`quantity`) ต้องเป็นจำนวนเต็มในช่วง `1–5` (รวมขอบ 1 และ 5)
- การสร้าง `orders` และ `order_items` ต้องอยู่ใน transaction เดียวกัน (สำเร็จทั้งหมด หรือ rollback ทั้งหมด)
- เจ้าของเท่านั้นที่อ่านหรือยกเลิกคำสั่งซื้อได้ และยกเลิกได้เฉพาะสถานะ `pending` → `cancelled`

---

## ตารางกรณีทดสอบ (อย่างน้อย 8 กรณี)

| # | กรณีทดสอบ | ข้อมูลเข้า (Input / Precondition) | ผลที่คาด (Expected Result) | ข้อมูลที่ห้ามถูกบันทึก / ห้ามเปลี่ยน |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | สร้างคำสั่งซื้อสำเร็จ (กรณีปกติ) | `actorId = "buyer-a"`, `productId = "pen-01"` (ใน DB: ชื่อ `"Blue Pen"`, ราคา `12900` สตางค์), `quantity = 2` | คืนผล `created`; สร้าง `orders` (`ownerId = "buyer-a"`, `status = "pending"`) และ `order_items` (`productNameSnapshot = "Blue Pen"`, `unitPriceCents = 12900`, `quantity = 2`, ยอดรวม `25800` สตางค์) | ข้อมูลสินค้าในตาราง `products` ต้องไม่ถูกแก้ไข |
| **TC-02** | สร้างคำสั่งซื้อสำเร็จที่ค่าขอบล่าง (`quantity = 1`) | `actorId = "buyer-a"`, `productId = "pen-01"`, `quantity = 1` | คืนผล `created`; สร้าง `orders` สถานะ `pending` และ `order_items` จำนวน `1` ชิ้น | ข้อมูลสินค้าในตาราง `products` และคำสั่งซื้อเดิมต้องไม่เปลี่ยน |
| **TC-03** | สร้างคำสั่งซื้อสำเร็จที่ค่าขอบบน (`quantity = 5`) | `actorId = "buyer-a"`, `productId = "pen-01"`, `quantity = 5` | คืนผล `created`; สร้าง `orders` สถานะ `pending` และ `order_items` จำนวน `5` ชิ้น | ข้อมูลสินค้าในตาราง `products` และคำสั่งซื้อเดิมต้องไม่เปลี่ยน |
| **TC-04** | ปฏิเสธจำนวนที่ไม่ถูกต้อง (`0`, `6`, `-1`, `1.5`) | `actorId = "buyer-a"`, `productId = "pen-01"`, `quantity` เป็น `0` หรือ `6` หรือ `-1` หรือ `1.5` | คืนผล `invalid_input` | **ห้าม**สร้างแถวใหม่ใน `orders` และ **ห้าม**สร้างแถวใหม่ใน `order_items` |
| **TC-05** | ปฏิเสธเมื่อไม่พบสินค้าในฐานข้อมูล | `actorId = "buyer-a"`, `productId = "not-exist"`, `quantity = 1` | คืนผล `product_not_found` | **ห้าม**สร้างแถวใหม่ใน `orders` และ **ห้าม**สร้างแถวใหม่ใน `order_items` |
| **TC-06** | Price Snapshot: ราคาสินค้าเปลี่ยนภายหลัง | 1) สร้างคำสั่งซื้อ `pen-01` ขณะราคาใน DB เป็น `12900` สตางค์<br>2) อัปเดตราคา `pen-01` ใน DB เป็น `14900` สตางค์ | เมื่ออ่านคำสั่งซื้อเดิม `order_items.unitPriceCents` ยังคงเป็น `12900` สตางค์ และชื่อยังคงเป็นชื่อตอนสั่ง | **ห้าม**แก้ไข `productNameSnapshot` และ `unitPriceCents` ใน `order_items` ของคำสั่งซื้อเดิมตามราคาใหม่ใน `products` |
| **TC-07** | Client ส่งราคาหรือ ownerId ปลอมมา | `actorId = "buyer-a"`, `productId = "pen-01"` (ราคาจริง `12900`), `quantity = 1` และ input มีค่าปลอม `priceCents = 1`, `ownerId = "buyer-b"` | คืนผล `created`; ระบบเพิกเฉยค่าปลอมจาก client โดยบันทึก `ownerId = "buyer-a"` และ `unitPriceCents = 12900` จาก DB | **ห้าม**ใช้ `priceCents` หรือ `ownerId` ที่ส่งมาจาก client มาบันทึกลงฐานข้อมูล |
| **TC-08** | Rollback เมื่อบันทึก `order_items` ไม่สำเร็จ | `actorId = "buyer-a"`, `productId = "pen-01"`, `quantity = 2` โดยจำลองให้ขั้นตอนบันทึก `order_items` เกิด error | ระบบเกิด error / ยกเลิก transaction และทำ rollback | **ห้าม**เหลือแถวใหม่ในตาราง `orders` และ **ห้าม**เหลือข้อมูลค้างใน `order_items` |
| **TC-09** | เจ้าของยกเลิกคำสั่งซื้อสถานะ `pending` | `actorId = "buyer-a"` เรียก `cancelOrder` กับ order ของ `"buyer-a"` ที่มีสถานะ `pending` | คืนผล `cancelled`; สถานะของ order เปลี่ยนเป็น `cancelled` | ข้อมูล `ownerId`, `order_items` และข้อมูลของ order อื่นต้องไม่เปลี่ยน |
| **TC-10** | ผู้ใช้อื่นพยายามยกเลิกคำสั่งซื้อ (Ownership Check) | `actorId = "buyer-b"` เรียก `cancelOrder` กับ order ของ `"buyer-a"` ที่มีสถานะ `pending` | คืนผล `order_not_found` (ปฏิเสธการเข้าถึง) | สถานะของ order ต้องยังเป็น `pending` และข้อมูลใน DB ต้องไม่เปลี่ยน |
| **TC-11** | ยกเลิกคำสั่งซื้อที่สถานะไม่อนุญาต (`confirmed`, `cancelled`) | `actorId = "buyer-a"` เรียก `cancelOrder` กับ order ของตนเองที่มีสถานะ `confirmed` หรือ `cancelled` | คืนผล `invalid_transition` | สถานะเดิม (`confirmed` หรือ `cancelled`) และข้อมูลทั้งหมดของ order ต้องไม่เปลี่ยน |

---
