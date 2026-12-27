# Week 9: Service boundary map

## Catalog Service
- **หน้าที่และตาราง/fields:** ดูแลข้อมูลสินค้าและราคาปัจจุบัน เป็นเจ้าของตาราง `products` (เช่น `id`, `name` และราคาตาม schema เดิมจาก Week 5; สัปดาห์นี้ยังไม่เพิ่ม category table หรือ availability logic)
- **Entry point:** `services/catalog/src/index.ts`
- **Config:** `services/catalog/src/config.ts` (กำหนดชื่อ service, `CATALOG_PORT=3101` และ database path) และ `services/catalog/drizzle.config.ts`
- **Schema:** `services/catalog/src/db/schema.ts` (และ database client ที่ `services/catalog/src/db/client.ts`)
- **Migration folder:** `services/catalog/drizzle/`
- **SQLite path:** `services/catalog/data/catalog.sqlite`
- **Port และ health URL:** Port `3101` / `http://localhost:3101/health` (ตรวจว่า process ตอบกลับและเชื่อมต่อ `catalog.sqlite` ได้ด้วย `SELECT 1`)

## Order Service
- **หน้าที่และตาราง/fields:** ดูแลข้อมูลคำสั่งซื้อ เป็นเจ้าของตาราง `orders` และ `order_items` โดยเก็บ `productId` เป็น reference ID และเก็บ **snapshot** ของชื่อและราคาสินค้า ณ เวลาสั่งซื้อ (ไม่มี foreign key ข้ามฐานข้อมูล)
- **Entry point:** `services/orders/src/index.ts`
- **Config:** `services/orders/src/config.ts` (กำหนดชื่อ service, port `3102` และ database path) และ `services/orders/drizzle.config.ts`
- **Schema:** `services/orders/src/db/schema.ts` (และ database client ที่ `services/orders/src/db/client.ts`)
- **Migration folder:** `services/orders/drizzle/`
- **SQLite path:** `services/orders/data/orders.sqlite`
- **Port และ health URL:** Port `3102` / `http://localhost:3102/health` (ตรวจว่า process ตอบกลับและเชื่อมต่อ `orders.sqlite` ได้ด้วย `SELECT 1`)

## Dependency ที่อนุญาตและที่ห้าม
- **อนุญาต/แผน Week 10:**
  - แต่ละ Service ใช้งาน config, schema, Drizzle client และไฟล์ SQLite ของตนเองเท่านั้น
  - Order เก็บ `productId` เป็นรหัสอ้างอิงร่วมกับ snapshot (ชื่อและราคาขณะสั่งซื้อ)
  - แผนสำหรับ Week 10: การสื่อสารระหว่าง Order และ Catalog (เช่น ดึงข้อมูลสินค้าตอนสร้างคำสั่งซื้อ) จะทำผ่าน HTTP API โดยไม่แตะฐานข้อมูลกันโดยตรง
- **ห้าม:**
  - ห้ามเปิดไฟล์ SQLite ของอีก Service โดยตรง (`Order` ห้ามเปิด `catalog.sqlite` และ `Catalog` ห้ามเปิด `orders.sqlite`)
  - ห้าม import schema, database client หรือโค้ดภายในข้ามระหว่าง `services/catalog/` และ `services/orders/`
  - ห้ามสร้าง foreign key ข้ามฐานข้อมูล
  - ใน Week 9 ยังไม่สร้าง endpoint สำหรับสั่งซื้อ และยังไม่ให้ Order เรียก Catalog ผ่าน HTTP

## Trade-off
- **ประโยชน์:** แยกความรับผิดชอบและเจ้าของข้อมูลชัดเจน พัฒนา/นำขึ้นใช้งาน (independent deployment) และขยายทรัพยากรเฉพาะ Service ที่มีผู้ใช้งานมากได้อิสระ
- **ต้นทุน:** เพิ่มงานดูแลระบบและการสื่อสารระหว่าง Service (ต้องมีหลาย process, config, migration และต้องรับมือปัญหาอย่าง network failure หรือความซับซ้อนในการทำข้อมูล snapshot เมื่อเทียบกับ modular monolith)

## Acceptance cases (สำหรับตรวจใน Action ถัดไป)

| กรณีที่ตรวจ | ผลที่คาด | ผลจริง | สถานะ |
| :--- | :--- | :--- | :--- |
| **ฐานข้อมูลแยกไฟล์กัน** | Catalog ใช้ `services/catalog/data/catalog.sqlite` และ Order ใช้ `services/orders/data/orders.sqlite` คนละไฟล์กัน | | |
| **Port แยกกัน** | Catalog ทำงานที่ port `3101` และ Order ทำงานที่ port `3102` แยกกันเป็นคนละ process | | |
| **Health check** | `GET http://localhost:3101/health` และ `GET http://localhost:3102/health` ตอบกลับ HTTP `200` พร้อมระบุชื่อ Service และชื่อฐานข้อมูลที่ตรงกับ config (โดยไม่เปิดเผยข้อมูลลับ) | | |
| **ขอบเขตข้อมูลและ Imports** | ไม่มีการ import schema/client หรือเปิดไฟล์ฐานข้อมูลข้าม Service โดยตรงในทั้งสอง Service | | |
| **Drizzle & Migrations** | URL ฐานข้อมูลใน `drizzle.config.ts` ของแต่ละ Service ตรงกับ `databasePath` และ migration แยกอยู่ในโฟลเดอร์ของตนเอง | | |
| **Code check & Git** | รัน `bun run check` ผ่านไม่มี error และ `git diff --check` ไม่แจ้งปัญหา รวมถึงไม่มีไฟล์ SQLite ทดสอบถูก stage | | |
```[cite: 1]

*(หมายเหตุ: path ข้างต้นอ้างอิงจาก working directory `microservices/` ตามสไลด์ครับ)* สามารถนำไปปรับชื่อ field ในตาราง `products`, `orders`, `order_items` ให้ตรงกับ schema เดิมของคุณใน Week 5 ได้เลยครับ

ถ้าพร้อมแล้ว อยากให้ช่วยร่างโครงสร้างไฟล์โค้ดตั้งต้น (`config.ts`, `schema.ts`, `client.ts`, `app.ts`, `index.ts`) สำหรับ Action 2 ต่อเลยไหมครับ?