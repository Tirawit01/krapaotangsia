# 💰 คู่มือการใช้งานระบบ "กระเป๋าตังเสี่ย" (krapaotangsia BY Koko)

ระบบบริหารจัดการรายรับ-รายจ่าย และพอร์ตการลงทุนส่วนตัว เชื่อมต่อข้อมูลกับ Google Sheets พร้อมระบบแจ้งเตือนผ่าน Discord Webhook

## 🌟 ฟีเจอร์หลัก (Features)
- **บันทึกรายการ:** รองรับ รายรับ, รายจ่าย และการลงทุน
- **Dashboard สวยงาม:** แสดงสรุปยอดคงเหลือ รายรับ รายจ่าย และกราฟวงกลม (Chart.js)
- **ระบบงบประมาณ (Budget):** ตั้งงบรายเดือน พร้อมแถบ Progress Bar แจ้งเตือนเมื่อใช้เงินใกล้เกินงบ
- **ระบบเป้าหมาย (Goals):** ตั้งเป้าหมายการออมเงิน
- **การแจ้งเตือน:** ยิงข้อความเข้า Discord อัตโนมัติเมื่อมีการบันทึกรายการใหม่
- **ระบบหลังบ้าน Cloud:** ใช้ Google Sheets เป็นฐานข้อมูล (ผ่าน Google Apps Script)
- **Responsive Design:** ใช้งานได้ลื่นไหลทั้งบนคอมพิวเตอร์และมือถือ

---

## 🛠️ เทคโนโลยีที่ใช้ (Tech Stack)
- **Frontend:** HTML5, CSS3 (Vanilla CSS), Bootstrap 5, JavaScript (ES6)
- **Charts:** Chart.js
- **Icons:** Font Awesome 6
- **Backend/Database:** Google Apps Script (GAS) & Google Sheets
- **Deployment:** Netlify
- **Integration:** Discord Webhook API

---

## 🚀 วิธีการติดตั้งและตั้งค่า (Setup Guide)

### 1. ส่วนของ Google Sheets & Apps Script
1. สร้าง Google Sheets ใหม่ และตั้งชื่อ Sheet ว่า `Data`
2. เตรียมหัวตาราง (Header) ดังนี้:
   - Column A: `ID`
   - Column B: `Datetime`
   - Column C: `Type`
   - Column D: `Category`
   - Column E: `Amount`
   - Column F: `Note`
3. ไปที่เมนู **Extensions > Apps Script**
4. คัดลอกโค้ดจากไฟล์ `data.gs` ไปวางในโครงการ Apps Script
5. กด **Deploy > New Deployment**
   - Select type: **Web App**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. คัดลอก **Web App URL** ที่ได้มา

### 2. ส่วนของ Discord Webhook
1. ไปที่ Server Discord ของคุณ
2. เข้าไปที่ **Server Settings > Integrations > Webhooks**
3. สร้าง Webhook ใหม่และคัดลอก **Webhook URL**

### 3. ส่วนของ Frontend (`app.js`)
เปิดไฟล์ `app.js` และแก้ไขส่วน **CONFIG ZONE** ที่อยู่ด้านบนสุดของไฟล์:

```javascript
// ==========================================
// ⚙️ CONFIG ZONE
// ==========================================
const GAS_URL = "ใส่_URL_ที่ได้จาก_Apps_Script_ตรงนี้";
const DISCORD_WEBHOOK_URL = "ใส่_URL_ของ_Discord_Webhook_ตรงนี้";
```

---

## 📁 โครงสร้างไฟล์ (Project Structure)
- `index.html` : โครงสร้างหน้าเว็บและสไตล์หลัก (CSS)
- `app.js` : ลอจิกการทำงานของฝั่ง Client (Fetch ข้อมูล, Render กราฟ, แจ้งเตือน)
- `data.gs` : โค้ดสำหรับฝั่ง Google Apps Script (จัดการฐานข้อมูลใน Google Sheets)
- `.netlify/` : ไฟล์สำหรับตั้งค่าการ Deploy บน Netlify

---

## 📱 การใช้งาน (Usage)
1. **เพิ่มรายการ:** เลือกประเภท (รายรับ/รายจ่าย/ลงทุน) กรอกหมวดหมู่ จำนวนเงิน และหมายเหตุ แล้วกด "บันทึกรายการ"
2. **แก้ไข/ลบ:** สามารถกดไอคอน 📝 (แก้ไข) หรือ 🗑️ (ลบ) ในตารางรายการทั้งหมดได้ทันที
3. **ตั้งงบประมาณ:** กรอกจำนวนเงินในช่อง "งบประมาณรายเดือน" แล้วกดติ๊กถูกเพื่อบันทึก
4. **การลงทุน:** หากเลือกหมวดหมู่เป็น "📈 การลงทุน" ระบบจะนำไปคำนวณในส่วนสรุปการลงทุนให้โดยเฉพาะ

---

## 👨‍💻 พัฒนาโดย
**TIRAWIT : KOKO SHOP**
- Facebook: [Tirawit Sukkhao](https://web.facebook.com/tirawit.tirawit)
- © 2026 กระเป๋าตังเสี่ย

---
*หมายเหตุ: เพื่อความปลอดภัย ไม่ควรเปิดเผย GAS_URL และ Discord Webhook URL ของคุณให้ผู้อื่นทราบ*
