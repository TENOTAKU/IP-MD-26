# API รายการสินค้า
สถานะ: PROPOSED
รุ่น: v1
เจ้าของข้อเสนอ: Microservice

คำขอ: GET /api/v1/catalog/products
Request body: ไม่ส่ง
Query: available เลือกใส่ได้ รับ true หรือ false


const express = require('express');

const app = express();

const PORT = 3000;

// ข้อมูลสินค้า
const products = [
    {
        id: 'pencil',
        name: 'ดินสอ',
        priceSatang: 1200,
        available: true
    },
    {
        id: 'ruler',
        name: 'ไม้บรรทัด',
        priceSatang: 2000,
        available: false
    },
    {
        id: 'eraser',
        name: 'ยางลบ',
        priceSatang: 800,
        available: true
    },
    {
        id: 'sharpener',
        name: 'กบเหลาดินสอ',
        priceSatang: 1500,
        available: false
    }
];

// GET Product Catalog API
app.get('/api/v1/catalog/products', (req, res) => {

    // รับค่า Query Parameter
    const available = req.query.available;

    // เริ่มต้นให้แสดงสินค้าทั้งหมด
    let result = products;

    // ตรวจสอบว่ามีการส่ง available มาหรือไม่
    if (available !== undefined) {

        // ตรวจสอบว่าค่าที่ส่งมาเป็น true หรือ false
        if (available !== 'true' && available !== 'false') {
            return res.status(400).json({
                message: 'available must be true or false'
            });
        }

        // กรองข้อมูลสินค้า
        const availableBoolean = available === 'true';

        result = products.filter(product => {
            return product.available === availableBoolean;
        });
    }
