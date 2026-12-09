# Act 3 --- บันทึกผลทดสอบ Authentication และ Authorization

ชื่อเล่น: \[เท็น\]\
เลขที่: \[23\]

## 1. ตารางบันทึกผลทดสอบ

| กรณีตรวจ | ผลที่คาด | ผลที่ตรวจจริง | สถานะ |
| :--- | :--- | :--- | :---: |
| **ไม่มี Cookie: Resources** | `401` และ `UNAUTHENTICATED` | `HTTP/1.1 401 Unauthorized` และ `{"error":{"code":"UNAUTHENTICATED"}}` |  ผ่าน |
| **Unknown Session: Resources** | `401` และ `UNAUTHENTICATED` | Unit Test `rejects an unknown session` ผ่าน |  ผ่าน |
| **Buyer: Resources** | `200` และรายการสินค้าตาม Contract | `HTTP/1.1 200 OK` ได้สินค้า USB-C Adapter และ Wireless Keyboard |  ผ่าน |
| **Buyer: Admin Audit** | `403` และ `FORBIDDEN`; ไม่มีข้อมูล Audit | `HTTP/1.1 403 Forbidden` และ `{"error":{"code":"FORBIDDEN"}}` |  ผ่าน |
| **Admin: Admin Audit** | `200` และ `data.allowed` เป็น `true` | `HTTP/1.1 200 OK` และ `{"data":{"allowed":true}}` |  ผ่าน |
| `bun test test/auth.test.ts` | Tests ผ่านทั้งหมด | `4 pass, 0 fail, 10 expect() calls` |  ผ่าน |
| `bun run check` | คำสั่งสำเร็จ | `22 pass, 0 fail, 35 expect() calls` |  ผ่าน |
## 2. Output จริงของ Unit Test

คำสั่ง:

``` bash
bun test test/auth.test.ts
```

ผลที่ได้:

``` text
bun test v1.4.5 (a7733435c)

test\\auth.test.ts:
✓ rejects a request without a session [11.34ms]
✓ rejects an unknown session [0.48ms]
✓ allows buyer resources but denies admin audit [0.94ms]
✓ allows the seeded admin session to access admin audit [0.16ms]

 4 pass
 0 fail
 10 expect() calls
Ran 4 tests across 1 file. [189.00ms]
```

## 3. Output จริงของ bun run check

คำสั่ง:

``` bash
bun run check
```

ผลที่เห็นใน Terminal:

``` text
22 pass
0 fail
35 expect() calls
```

## 4. Output จริงของ curl

### 4.1 ไม่มี Cookie: Resources

คำสั่ง:

``` bash
curl.exe -i http://localhost:3000/api/v1/week7/demo/resources
```

ผลที่ได้:

``` http
HTTP/1.1 401 Unauthorized
Content-Type: application/json;charset=utf-8
```

``` json
{"error":{"code":"UNAUTHENTICATED"}}
```

### 4.2 Buyer: Resources

คำสั่ง:

``` bash
curl.exe -i -H "Cookie: demo_session=week7-test-buyer" http://localhost:3000/api/v1/week7/demo/resources
```

ผลที่ได้:

``` http
HTTP/1.1 200 OK
Content-Type: application/json;charset=utf-8
```

``` json
{"data":[{"id":"res-201","code":"ADP-USB-C-01","name":"USB-C Adapter"},{"id":"res-202","code":"KBD-WL-02","name":"Wireless Keyboard"}]}
```

### 4.3 Buyer: Admin Audit

คำสั่ง:

``` bash
curl.exe -i -H "Cookie: demo_session=week7-test-buyer" http://localhost:3000/api/v1/week7/demo/admin/audit
```

ผลที่ได้:

``` http
HTTP/1.1 403 Forbidden
Content-Type: application/json;charset=utf-8
```

``` json
{"error":{"code":"FORBIDDEN"}}
```

### 4.4 Admin: Admin Audit

คำสั่ง:

``` bash
curl.exe -i -H "Cookie: demo_session=week7-test-admin" http://localhost:3000/api/v1/week7/demo/admin/audit
```

ผลที่ได้:

``` http
HTTP/1.1 200 OK
Content-Type: application/json;charset=utf-8
```

``` json
{"data":{"allowed":true}}
```

## 5. คำอธิบายรายบุคคล

จากการทดสอบระบบ Authentication และ Authorization พบว่า Unit Test ผ่านทั้งหมด
4 Tests และการทดสอบผ่าน curl ก็ได้ผลตรงตามที่คาดหวัง โดยกรณีไม่มี Cookie
ระบบตอบกลับ 401 UNAUTHENTICATED ผู้ใช้ Buyer สามารถเข้าถึง Resources
ได้ด้วยสถานะ 200 แต่ไม่สามารถเข้าถึง Admin Audit ได้ โดยระบบตอบกลับ 403
FORBIDDEN ส่วนผู้ใช้ Admin สามารถเข้าถึง Admin Audit ได้ด้วยสถานะ 200 และได้รับค่า
`data.allowed` เป็น `true`

นอกจากนี้ เมื่อรันคำสั่ง `bun run check` พบว่าผ่านทั้งหมด 22 Tests ไม่มีข้อผิดพลาด และมี
35 `expect()` calls
