// ==========================================
// ⚙️ CONFIG ZONE (ตั้งค่าลิงก์เชื่อมต่อตรงนี้)
// ==========================================
const GAS_URL = "https://script.google.com/macros/s/AKfycbw25n13gk0ot_S3nhFvHcqcgOKU7CQFzkfCqG7B2BJJgjcPcrXaq6gEaoLHFocP-TbLLQ/exec";
const DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/1512759039766036490/f6JqIHHRJ9GxklfRQxhC8Ci7LOVpBxpDWcEyxbPweGugJwcsAqt3Pk2Sitcg51TjVIT5"; 

let data = [];
const ctx = document.getElementById("chart");
let chart;

// ==========================================
// 1. โหลดข้อมูลจาก Google Apps Script
// ==========================================
async function loadData(){
    try{
        const res = await fetch(GAS_URL);
        data = await res.json();
        render();
    }catch(err){
        console.error(err);
        showToast("โหลดข้อมูลไม่สำเร็จ", "danger");
    }
}

// ==========================================
// 2. ระบบ Toast แจ้งเตือน
// ==========================================
function showToast(message, type="info"){
    let container = document.getElementById("toastContainer");
    if (!container) {
        container = document.createElement("div");
        container.id = "toastContainer";
        container.style.cssText = "position: fixed; bottom: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px;";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    let bg = "#0ea5e9";
    if(type === "success") bg = "#10b981";
    if(type === "warning") bg = "#f59e0b";
    if(type === "danger") bg = "#ef4444";

    toast.style.cssText = `background: ${bg}; color: white; padding: 12px 24px; border-radius: 12px; box-shadow: 0 5px 15px rgba(0,0,0,0.3); font-family: 'Prompt', sans-serif; transition: all 0.3s ease; opacity: 0; transform: translateY(20px);`;
    toast.innerHTML = message;

    container.appendChild(toast);
    
    setTimeout(() => { toast.style.opacity = "1"; toast.style.transform = "translateY(0)"; }, 50);
    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(-20px)";
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==========================================
// 3. เพิ่มรายการใหม่ (แผงควบคุมฝั่งขวา)
// ==========================================
async function addTransaction(){
    const type = document.getElementById("type").value;
    const category = document.getElementById("category").value || "ทั่วไป";
    const amount = Number(document.getElementById("amount").value);
    const note = document.getElementById("note").value || "-";
    
    const entryPrice = Number(document.getElementById("entryPrice")?.value) || 0;
    const exitPrice = Number(document.getElementById("exitPrice")?.value) || 0;

    if(!amount){
        showToast("กรอกจำนวนเงิน", "warning");
        return;
    }

    const item = {
        action: "add",
        id: crypto.randomUUID(),
        datetime: new Date().toLocaleString("th-TH"),
        type,
        category,
        amount,
        entryPrice,
        exitPrice,
        note
    };

    try{
        showToast("กำลังบันทึกรายการ...", "info");
        await fetch(GAS_URL, {
            method: "POST",
            body: JSON.stringify(item)
        });

        document.getElementById("amount").value = "";
        document.getElementById("note").value = "";
        if(document.getElementById("entryPrice")) document.getElementById("entryPrice").value = "";
        if(document.getElementById("exitPrice")) document.getElementById("exitPrice").value = "";

        showToast("บันทึกสำเร็จ", "success");
        
        sendDiscordWebhook(item);
        
        loadData();
    }catch(err){
        console.error(err);
        showToast("บันทึกไม่สำเร็จ", "danger");
    }
}

// ==========================================
// 4. ระบบแก้ไขข้อมูลรายการ (Modal)
// ==========================================
function editItem(id){
    const item = data.find(x => x.id === id);
    if(!item) return;

    document.getElementById('editId').value = item.id;
    document.getElementById('editType').value = item.type;
    document.getElementById('editCategory').value = item.category;
    document.getElementById('editAmount').value = item.amount;
    document.getElementById('editNote').value = item.note;
    
    if(document.getElementById('editEntryPrice')) document.getElementById('editEntryPrice').value = item.entryPrice || 0;
    if(document.getElementById('editExitPrice')) document.getElementById('editExitPrice').value = item.exitPrice || 0;

    try {
        const modalEl = document.getElementById('editModal');
        let modalObj = bootstrap.Modal.getInstance(modalEl); 
        if (!modalObj) {
            modalObj = new bootstrap.Modal(modalEl);
        }
        modalObj.show();
    } catch(e) {
        console.error("เรียกเปิด Modal บูทสแตรปพัง: ", e);
        alert("ไม่สามารถเปิดป๊อปอัพได้");
    }
    
    showToast("กำลังแก้ไขรายการ", "info");
}

async function saveEdit() {
    const id = document.getElementById('editId').value;
    const type = document.getElementById('editType').value;
    const category = document.getElementById('editCategory').value;
    const amount = Number(document.getElementById('editAmount').value);
    const note = document.getElementById('editNote').value || "-";
    
    const entryPrice = Number(document.getElementById('editEntryPrice')?.value) || 0;
    const exitPrice = Number(document.getElementById('editExitPrice')?.value) || 0;

    if(!amount){
        showToast("กรุณากรอกจำนวนเงิน", "warning");
        return;
    }

    const originalItem = data.find(x => x.id === id);
    const datetime = originalItem ? originalItem.datetime : new Date().toLocaleString("th-TH");

    const item = {
        action: "update",
        id,
        datetime,
        type,
        category,
        amount,
        entryPrice,
        exitPrice,
        note
    };

    try {
        showToast("กำลังอัปเดตข้อมูล...", "info");
        
        const modalEl = document.getElementById('editModal');
        const modalObj = bootstrap.Modal.getInstance(modalEl);
        if (modalObj) modalObj.hide();

        await fetch(GAS_URL, {
            method: "POST",
            body: JSON.stringify(item)
        });

        showToast("แก้ไขข้อมูลสำเร็จ", "success");
        loadData(); 
    } catch(err) {
        console.error(err);
        showToast("แก้ไขข้อมูลไม่สำเร็จ", "danger");
    }
}

// ==========================================
// 5. ระบบลบข้อมูล
// ==========================================
async function del(id){
    if(!confirm("ยืนยันการลบรายการนี้?")) return;

    try{
        showToast("กำลังลบรายการ...", "info");
        await fetch(GAS_URL, {
            method: "POST",
            body: JSON.stringify({
                action: "delete",
                id: id
            })
        });

        showToast("ลบสำเร็จ", "success");
        loadData();
    }catch(err){
        console.error(err);
        showToast("ลบไม่สำเร็จ", "danger");
    }
}

// ==========================================
// 6. การเรนเดอร์ตาราง และ กราฟวงกลม 
// ==========================================
function render(){
    let income = 0;
    let expense = 0;
    let investment = 0;

    // เพิ่มตัวแปรสำหรับคำนวณกำไร/ขาดทุนการลงทุนบนหน้าเว็บ
    let investmentIncome = 0;
    let investmentExpense = 0;

    const tbody = document.getElementById("tbody");
    tbody.innerHTML = "";

    data.forEach(x => {
        let typeBadge = "";
        let amountClass = "";
        let prefix = "";
        
        let entryExitHTML = `<span class="text-muted" style="opacity: 0.4;">-</span>`;
        let pnlHTML = `<span class="text-muted" style="opacity: 0.4;">-</span>`;

        if(x.type === "income") {
            income += Number(x.amount);
            typeBadge = `<span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">รายรับ</span>`;
            amountClass = "text-income";
            prefix = "+";

            // ถ้าเป็นรายรับจากหมวดหมู่ลงทุน
            if (x.category === "📈 การลงทุน") {
                investmentIncome += Number(x.amount);
            }
        }
        else if(x.type === "expense") {
            expense += Number(x.amount);
            typeBadge = `<span class="badge" style="background: rgba(244, 63, 94, 0.15); color: #f43f5e;">รายจ่าย</span>`;
            amountClass = "text-expense";
            prefix = "-";

            // ถ้าเป็นรายจ่ายจากหมวดหมู่ลงทุน
            if (x.category === "📈 การลงทุน") {
                investmentExpense += Number(x.amount);
            }
        }
        else if(x.type === "investment") {
            investment += Number(x.amount); // ยอดลงทุนตั้งต้น
            typeBadge = `<span class="badge" style="background: rgba(168, 85, 247, 0.15); color: #a855f7;">ลงทุน</span>`;
            amountClass = "text-invest";
            prefix = "📈 ";
            
            if(x.entryPrice && x.exitPrice) {
                entryExitHTML = `
                    <div class="badge-invest-info mb-1" style="font-size: 0.8rem; background: rgba(31,41,66,0.6); padding: 2px 6px; border-radius: 4px; border: 1px solid #475569; color:#cbd5e1;">In: ${Number(x.entryPrice).toLocaleString()}</div>
                    <div class="badge-invest-info" style="font-size: 0.8rem; background: rgba(31,41,66,0.6); padding: 2px 6px; border-radius: 4px; border: 1px solid #475569; color:#cbd5e1;">Out: ${Number(x.exitPrice).toLocaleString()}</div>
                `;
                
                let pnlPercent = ((Number(x.exitPrice) - Number(x.entryPrice)) / Number(x.entryPrice)) * 100;
                let pnlCash = (pnlPercent / 100) * Number(x.amount);
                
                if(pnlPercent >= 0) {
                    pnlHTML = `<span class="pnl-gain" style="color: #10b981; font-weight: 600; text-shadow: 0 0 8px rgba(16,185,129,0.3);">+${pnlCash.toLocaleString()} (+${pnlPercent.toFixed(2)}%)</span>`;
                } else {
                    pnlHTML = `<span class="pnl-loss" style="color: #f43f5e; font-weight: 600; text-shadow: 0 0 8px rgba(244,63,94,0.3);">${pnlCash.toLocaleString()} (${pnlPercent.toFixed(2)}%)</span>`;
                }
            }
        }

        const row = document.createElement("tr");
        // 🎯 แก้ไขตรงนี้: แยก <td> ของ entryExitHTML และ pnlHTML ออกจากกันเพื่อให้ตรงกับจำนวน 8 คอลัมน์บนหัวตาราง
        row.innerHTML = `
            <td style="color: #94a3b8; font-size: 0.9rem;">${x.datetime}</td>
            <td>${typeBadge}</td>
            <td class="fw-medium">${x.category}</td>
            <td class="${amountClass}">${prefix}${Number(x.amount).toLocaleString()} บาท</td>   
            <td class="text-muted" style="font-size: 0.9rem;">${x.note}</td>
            <td>
                <button class="btn btn-sm btn-edit me-1" onclick="editItem('${x.id}')">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-delete" onclick="del('${x.id}')">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });

    // คำนวณกำไร/ขาดทุนสุทธิจากการลงทุน
    const investmentProfit = investmentIncome - investmentExpense - investment;

    // แสดงผลบนหน้าเว็บตามสถิติกระเป๋าหลัก
    document.getElementById("income").textContent = income.toLocaleString();
    document.getElementById("expense").textContent = expense.toLocaleString();
    document.getElementById("balance").textContent = (income - expense - investment).toLocaleString();

    // อัปเดตการ์ด "สรุปการลงทุน" (id="investment") ให้แสดงเป็นกำไร/ขาดทุน พร้อมเปลี่ยนสีอัตโนมัติ
    const investmentEl = document.getElementById("investment");
    if (investmentProfit >= 0) {
        investmentEl.textContent = "+" + investmentProfit.toLocaleString();
        investmentEl.style.color = "#10b981";
    } else {
        investmentEl.textContent = investmentProfit.toLocaleString();
        investmentEl.style.color = "#f43f5e";
    }

    if(chart) chart.destroy();

    chart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["รายรับ", "รายจ่าย", "ลงทุน"],
            datasets: [{
                data: [income, expense, investment],
                backgroundColor: ["#10b981", "#f43f5e", "#a855f7"],
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            plugins: {
                legend: {
                    labels: {
                        color: "#94a3b8",
                        font: { family: "Prompt" }
                    }
                }
            }
        }
    });
}
// ==========================================
// 7. ระบบยิง Discord Webhook อัตโนมัติ + คำนวณยอดเงินคงเหลือสุทธิและสถิติต่างๆ
// ==========================================
function sendDiscordWebhook(newItem) {
    if (!DISCORD_WEBHOOK_URL || DISCORD_WEBHOOK_URL === "YOUR_DISCORD_WEBHOOK_URL_HERE") {
        console.log("⚠️ บ็อตไม่ทำงาน: ยังไม่ได้ระบุ DISCORD_WEBHOOK_URL ในโค้ด");
        return;
    }

    // 💰 ตัวแปรคำนวณยอดคงเหลือหลักสุทธิ
    let currentIncome = 0;
    let currentExpense = 0;
    let currentInvestment = 0;

    // 📈 ตัวแปรสรุปผลการลงทุนตามกติกา
    let investment = 0;
    let investmentIncome = 0;
    let investmentExpense = 0;

    // 1. วนข้อมูลสถิติเดิมทั้งหมดที่มีอยู่ในระบบสะสม (กติกาข้อ 2, 3, 4)
    data.forEach(x => {
        const amt = Number(x.amount);
        
        // เก็บสถิติก่อนหน้าฝั่งกระเป๋าตังหลัก
        if (x.type === 'income') currentIncome += amt;
        if (x.type === 'expense') currentExpense += amt;
        if (x.type === 'investment') currentInvestment += amt;

        // เก็บสถิติก่อนหน้าฝั่งระบบลงทุน
        if (x.type === "investment") {
            investment += amt;
        }
        if (x.type === "income" && x.category === "📈 การลงทุน") {
            investmentIncome += amt;
        }
        if (x.type === "expense" && x.category === "📈 การลงทุน") {
            investmentExpense += amt;
        }
    });

    // 5. รวมรายการธุรกรรมใหม่ล่าสุด (newItem) เข้าไปในผลการคำนวณสะสม
    const newAmt = Number(newItem.amount);
    
    // รวมรายการใหม่เข้ากระเป๋าตังหลัก
    if (newItem.type === 'income') currentIncome += newAmt;
    if (newItem.type === 'expense') currentExpense += newAmt;
    if (newItem.type === 'investment') currentInvestment += newAmt;

    // รวมรายการใหม่เข้าระบบการลงทุน
    if (newItem.type === "investment") {
        investment += newAmt;
    }
    if (newItem.type === "income" && newItem.category === "📈 การลงทุน") {
        investmentIncome += newAmt;
    }
    if (newItem.type === "expense" && newItem.category === "📈 การลงทุน") {
        investmentExpense += newAmt;
    }

    // 6. คำนวณกำไรสุทธิ และ ยอดเงินคงเหลือสุทธิรวมในบัญชีหลัก
    const investmentProfit = investmentIncome - investmentExpense - investment;
    let totalBalance = currentIncome - currentExpense - currentInvestment;

    let typeTH = "ทำรายการ";
    let colorDecimal = 9807270; 
    
    if (newItem.type === 'income') { typeTH = "💰 รายรับเข้ากระเป๋า"; colorDecimal = 1111664; } 
    if (newItem.type === 'expense') { typeTH = "💸 รายจ่ายออกไป"; colorDecimal = 16007006; } 
    if (newItem.type === 'investment') { typeTH = "📈 รายการลงทุนใหม่"; colorDecimal = 11032055; } 

    // 7. นำค่าตัวแปรทั้งหมดลงไปสร้างและแสดงผลผ่านฟิลด์บน Discord Embed
    let embedData = {
        username: "กระเป๋าตังเสี่ย Alert Bot 💰",
        avatar_url: "https://cdn-icons-png.flaticon.com/512/1170/1170576.png",
        embeds: [{
            title: `🔔 บันทึกธุรกรรมใหม่ [ ${typeTH} ]`,
            color: colorDecimal,
            description: `**มีข้อมูลอัปเดตเข้ามาในระบบบัญชีหลังบ้านของเสี่ย Peem**`,
            fields: [
                { name: "🗂️ หมวดหมู่", value: newItem.category, inline: true },
                { name: "💵 จำนวนเงิน", value: `**${Number(newItem.amount).toLocaleString()} ฿**`, inline: true },
                { name: "📝 หมายเหตุ", value: newItem.note || "-", inline: false },
                { 
                    name: "📈 สรุปผลการลงทุน", 
                    value: investmentProfit >= 0 
                        ? `🟢 กำไร: **${investmentProfit.toLocaleString()} บาท**` 
                        : `🔴 ขาดทุน: **${Math.abs(investmentProfit).toLocaleString()} บาท**`, 
                    inline: false 
                },
                { name: "🏦 ยอดเงินคงเหลือสุทธิรวมในบัญชี (Total Balance)", value: `🪐 **${totalBalance.toLocaleString()} บาท**`, inline: false }
            ],
            timestamp: new Date().toISOString(),
            footer: { text: "เป๋าตังเสี่ย Alert Bot" }
        }]
    };

    fetch(DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(embedData)
    })
    .then(res => console.log('🚀 ยิง Webhook พร้อมยอดคงเหลือเข้า Discord สำเร็จ!'))
    .catch(err => console.error('❌ เกิดข้อผิดพลาดในการส่ง Webhook:', err));
}

loadData();