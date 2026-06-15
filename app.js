// ==========================================
// ⚙️ CONFIG ZONE (ตั้งค่าลิงก์เชื่อมต่อตรงนี้)
// ==========================================
const GAS_URL = "";
const DISCORD_WEBHOOK_URL = "";

let data = [];
const ctx = document.getElementById("chart");
let chart;

// ==========================================
// 1. โหลดข้อมูลจาก Google Apps Script
// ==========================================
async function loadData() {
    try {
        const res = await fetch(GAS_URL);
        data = await res.json();
        render();
    } catch (err) {
        console.error(err);
        showToast("โหลดข้อมูลไม่สำเร็จ", "danger");
    }
}

// ==========================================
// 2. ระบบ Toast แจ้งเตือน
// ==========================================
function showToast(message, type = "info") {
    let container = document.getElementById("toastContainer");
    if (!container) {
        container = document.createElement("div");
        container.id = "toastContainer";
        container.style.cssText = "position: fixed; bottom: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px;";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    let bg = "#0ea5e9";
    if (type === "success") bg = "#10b981";
    if (type === "warning") bg = "#f59e0b";
    if (type === "danger") bg = "#ef4444";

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
async function addTransaction() {
    const type = document.getElementById("type").value;
    const category = document.getElementById("category").value || "ทั่วไป";
    const amount = Number(document.getElementById("amount").value);
    const note = document.getElementById("note").value || "-";

    const entryPrice = Number(document.getElementById("entryPrice")?.value) || 0;
    const exitPrice = Number(document.getElementById("exitPrice")?.value) || 0;

    if (!amount) {
        showToast("กรอกจำนวนเงิน", "warning");
        return;
    }

    const item = {
        action: "add",
        id: crypto.randomUUID(),
        datetime: new Date().toLocaleString("sv-SE", {
            timeZone: "Asia/Bangkok"
        }),
        type,
        category,
        amount,
        entryPrice,
        exitPrice,
        note
    };

    try {
        showToast("กำลังบันทึกรายการ...", "info");
        await fetch(GAS_URL, {
            method: "POST",
            body: JSON.stringify(item)
        });

        document.getElementById("amount").value = "";
        document.getElementById("note").value = "";
        if (document.getElementById("entryPrice")) document.getElementById("entryPrice").value = "";
        if (document.getElementById("exitPrice")) document.getElementById("exitPrice").value = "";

        showToast("บันทึกสำเร็จ", "success");

        sendDiscordWebhook(item);
        loadData();
    } catch (err) {
        console.error(err);
        showToast("บันทึกไม่สำเร็จ", "danger");
    }
}

// ==========================================
// 4. ระบบแก้ไขข้อมูลรายการ (Modal)
// ==========================================
function editItem(id) {
    const item = data.find(x => x.id === id);
    if (!item) return;

    document.getElementById('editId').value = item.id;
    document.getElementById('editType').value = item.type;
    document.getElementById('editCategory').value = item.category;
    document.getElementById('editAmount').value = item.amount;
    document.getElementById('editNote').value = item.note;

    if (document.getElementById('editEntryPrice')) document.getElementById('editEntryPrice').value = item.entryPrice || 0;
    if (document.getElementById('editExitPrice')) document.getElementById('editExitPrice').value = item.exitPrice || 0;

    try {
        const modalEl = document.getElementById('editModal');
        let modalObj = bootstrap.Modal.getInstance(modalEl);
        if (!modalObj) {
            modalObj = new bootstrap.Modal(modalEl);
        }
        modalObj.show();
    } catch (e) {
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

    if (!amount) {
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
    } catch (err) {
        console.error(err);
        showToast("แก้ไขข้อมูลไม่สำเร็จ", "danger");
    }
}

// ==========================================
// 5. ระบบลบข้อมูล
// ==========================================
async function del(id) {
    if (!confirm("ยืนยันการลบรายการนี้?")) return;

    try {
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
    } catch (err) {
        console.error(err);
        showToast("ลบไม่สำเร็จ", "danger");
    }
}

// ==========================================
// 6. การเรนเดอร์ตาราง และ กราฟวงกลม 
// ==========================================
function render() {
    let income = 0;
    let expense = 0;
    let investment = 0;

    let investmentIncome = 0;
    let investmentExpense = 0;

    const tbody = document.getElementById("tbody");
    tbody.innerHTML = "";

    // กรองเอาพวกแถวตั้งค่าระบบออกไป ไม่ให้แสดงเกะกะในตารางรายการปกติ
    const transactionRows = data.filter(x => x.type !== "config_budget" && x.type !== "config_goal");

    transactionRows.forEach(x => {
        let typeBadge = "";
        let amountClass = "";
        let prefix = "";

        if (x.type === "income") {
            income += Number(x.amount);
            typeBadge = `<span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #10b981;">รายรับ</span>`;
            amountClass = "text-income";
            prefix = "+";

            if (x.category === "📈 การลงทุน") {
                investmentIncome += Number(x.amount);
            }
        }
        else if (x.type === "expense") {
            expense += Number(x.amount);
            typeBadge = `<span class="badge" style="background: rgba(244, 63, 94, 0.15); color: #f43f5e;">รายจ่าย</span>`;
            amountClass = "text-expense";
            prefix = "-";

            if (x.category === "📈 การลงทุน") {
                investmentExpense += Number(x.amount);
            }
        }
        else if (x.type === "investment") {
            investment += Number(x.amount);
            typeBadge = `<span class="badge" style="background: rgba(168, 85, 247, 0.15); color: #a855f7;">ลงทุน</span>`;
            amountClass = "text-invest";
            prefix = "📈 ";
        }

        const row = document.createElement("tr");
        row.innerHTML = `
            <td style="color: #94a3b8; font-size: 0.9rem;">${x.datetime}</td>
            <td>${typeBadge}</td>
            <td class="fw-medium">${x.category}</td>
            <td class="${amountClass}">${prefix}${Number(x.amount).toLocaleString()} บาท</td>   
            <td class="text-muted" style="font-size: 0.9rem;">${x.note}</td>
            <td>
                <button class="btn btn-edit me-1" style="padding: 2px 8px; font-size: 0.75rem;" onclick="editItem('${x.id}')">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="btn btn-delete" style="padding: 2px 8px; font-size: 0.75rem;" onclick="del('${x.id}')">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });

    const investmentProfit = investmentIncome - investmentExpense - investment;
    let totalBalance = (income - expense - investment);

    document.getElementById("income").textContent = income.toLocaleString();
    document.getElementById("expense").textContent = expense.toLocaleString();
    document.getElementById("balance").textContent = totalBalance.toLocaleString();

    const investmentEl = document.getElementById("investment");
    if (investmentEl) {
        if (investmentProfit >= 0) {
            investmentEl.textContent = "+" + investmentProfit.toLocaleString();
            investmentEl.style.color = "#10b981";
        } else {
            investmentEl.textContent = investmentProfit.toLocaleString();
            investmentEl.style.color = "#f43f5e";
        }
    }

    updateDashboardSystems(expense, totalBalance);

    if (chart) chart.destroy();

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
// 7. ระบบยิง Discord Webhook อัตโนมัติ
// ==========================================
function sendDiscordWebhook(newItem) {
    if (!DISCORD_WEBHOOK_URL || DISCORD_WEBHOOK_URL === "YOUR_DISCORD_WEBHOOK_URL_HERE") {
        console.log("⚠️ บ็อตไม่ทำงาน: ยังไม่ได้ระบุ DISCORD_WEBHOOK_URL ในโค้ด");
        return;
    }

    let currentIncome = 0;
    let currentExpense = 0;
    let currentInvestment = 0;
    let investment = 0;
    let investmentIncome = 0;
    let investmentExpense = 0;

    data.forEach(x => {
        const amt = Number(x.amount);
        if (x.type === 'income') currentIncome += amt;
        if (x.type === 'expense') currentExpense += amt;
        if (x.type === 'investment') currentInvestment += amt;

        if (x.type === "investment") investment += amt;
        if (x.type === "income" && x.category === "📈 การลงทุน") investmentIncome += amt;
        if (x.type === "expense" && x.category === "📈 การลงทุน") investmentExpense += amt;
    });

    const newAmt = Number(newItem.amount);
    if (newItem.type === 'income') currentIncome += newAmt;
    if (newItem.type === 'expense') currentExpense += newAmt;
    if (newItem.type === 'investment') currentInvestment += newAmt;

    if (newItem.type === "investment") investment += newAmt;
    if (newItem.type === "income" && newItem.category === "📈 การลงทุน") investmentIncome += newAmt;
    if (newItem.type === "expense" && newItem.category === "📈 การลงทุน") investmentExpense += newAmt;

    const investmentProfit = investmentIncome - investmentExpense - investment;
    let totalBalance = currentIncome - currentExpense - currentInvestment;

    let typeTH = "ทำรายการ";
    let colorDecimal = 9807270;

    if (newItem.type === 'income') { typeTH = "💰 รายรับเข้ากระเป๋า"; colorDecimal = 1111664; }
    if (newItem.type === 'expense') { typeTH = "💸 รายจ่ายออกไป"; colorDecimal = 16007006; }
    if (newItem.type === 'investment') { typeTH = "📈 รายการลงทุนใหม่"; colorDecimal = 11032055; }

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

// ==========================================
// 8.  ระบบ Budget (ถ้าช่องกรอกว่าง = ลบข้อมูลเก่าใน Sheets)
// ==========================================
async function saveBudget() {
    const budgetInput = document.getElementById("monthlyBudget");

    if (!budgetInput) {
        showToast("❌ ไม่พบช่องกรอกงบประมาณ (id='monthlyBudget') ในหน้าเว็บ", "danger");
        return;
    }

    if (budgetInput.value.trim() === "") {
        if (!confirm("ต้องการลบข้อมูลการตั้งงบประมาณทั้งหมดใช่ไหมครับ?")) return;

        const targetsToDelete = data.filter(x => x.type === "config_budget");

        if (targetsToDelete.length === 0) {
            showToast("💡 ไม่มีข้อมูลค่างบประมาณให้ลบอยู่แล้วครับเสี่ย", "info");
            return;
        }

        try {
            showToast("⏳ กำลังเคลียร์ข้อมูลค่างบประมาณออกจาก Sheets...", "info");

            for (const item of targetsToDelete) {
                await fetch(GAS_URL, {
                    method: "POST",
                    body: JSON.stringify({
                        action: "delete",
                        id: item.id
                    })
                });
            }

            showToast("🗑️ ลบข้อมูลค่างบประมาณเก่าออกจาก Cloud เรียบร้อยแล้ว!", "success");
            loadData(); 
        } catch (err) {
            console.error(err);
            showToast("❌ เคลียร์ข้อมูลเก่าไม่สำเร็จ", "danger");
        }
        return; 
    }
    const amount = Number(budgetInput.value);
    if (amount <= 0) {
        showToast("⚠️ กรุณากรอกงบประมาณที่มากกว่า 0 บาท", "warning");
        return;
    }

    const budgetItem = {
        action: "add",
        id: "CONFIG_BUDGET_" + Date.now(),
        datetime: new Date().toLocaleString("sv-SE", { timeZone: "Asia/Bangkok" }),
        type: "config_budget", 
        category: "⚙️ ระบบ",
        amount: amount,
        note: "งบประมาณรายเดือน"
    };

    try {
        showToast("⏳ กำลังส่งข้อมูลยอดงบประมาณขึ้นคลาวด์ Sheets...", "info");
        await fetch(GAS_URL, {
            method: "POST",
            body: JSON.stringify(budgetItem)
        });

        showToast("🎉 บันทึกงบประมาณลง Google Sheets สำเร็จแล้วเสี่ย!", "success");
        loadData(); 
    } catch (err) {
        console.error(err);
        showToast("❌ ไม่สามารถเชื่อมต่อหลังบ้านเพื่อบันทึกงบได้", "danger");
    }
}

function updateDashboardSystems(totalExpense, totalBalance) {
    // ดึงค่างบประมาณล่าสุดจากข้อมูล (แถวล่าสุดที่เป็น config_budget)
    const latestBudget = data.slice().reverse().find(x => x.type === "config_budget")?.amount || 0;

    const budgetInput = document.getElementById("monthlyBudget");
    const budgetUsedEl = document.getElementById("budgetUsed");
    const progressBarEl = document.getElementById("budgetProgressBar");
    const budgetPercentEl = document.getElementById("budgetPercent");
    const alertTextEl = document.getElementById("budgetAlertText");
    if (budgetInput && latestBudget > 0 && document.activeElement !== budgetInput && budgetInput.value === "") {
        budgetInput.value = latestBudget;
    }

    if (latestBudget > 0) {
        let percent = (totalExpense / latestBudget) * 100;
        let displayPercent = percent.toFixed(1);

        if (budgetUsedEl) budgetUsedEl.textContent = `${totalExpense.toLocaleString()} / ${Number(latestBudget).toLocaleString()} ฿`;
        if (budgetPercentEl) {
            budgetPercentEl.textContent = `${displayPercent}%`;
            if (percent >= 90) budgetPercentEl.className = "fw-bold text-danger";
            else if (percent >= 70) budgetPercentEl.className = "fw-bold text-warning";
            else budgetPercentEl.className = "fw-bold text-info";
        }
        
        if (progressBarEl) {
            let barPercent = percent > 100 ? 100 : percent;
            progressBarEl.style.width = barPercent + "%";
            
            if (percent >= 90) {
                progressBarEl.style.backgroundColor = "#ef4444";
                if (alertTextEl) alertTextEl.innerHTML = `🚨 <span class="text-danger fw-bold">ใช้เงินดุเกินงบแล้วเสี่ย!</span>`;
            } else if (percent >= 70) {
                progressBarEl.style.backgroundColor = "#f59e0b";
                if (alertTextEl) alertTextEl.innerHTML = `⚠️ <span class="text-warning fw-bold">เริ่มใช้เงินเยอะแล้ว คุมงบหน่อยครับ</span>`;
            } else {
                progressBarEl.style.backgroundColor = "#10b981";
                if (alertTextEl) alertTextEl.innerHTML = `🟢 <span class="text-success fw-bold">การเงินปกติ</span>`;
            }
        }
    } else {
        if (budgetUsedEl) budgetUsedEl.textContent = "0 ฿";
        if (budgetPercentEl) budgetPercentEl.textContent = "0%";
        if (progressBarEl) progressBarEl.style.width = "0%";
        if (alertTextEl) alertTextEl.innerHTML = `💡 <span class="text-info">ยังไม่มีข้อมูลการตั้งงบประมาณ</span>`;
    }
}
// ==========================================
// 9. [🔥 UPDATED] ระบบเซฟเป้าหมายใหม่จาก
// ==========================================
async function saveNewGoal() {
    const titleInput = document.getElementById("goalTitle");
    const targetInput = document.getElementById("goalTarget");
    const currentInput = document.getElementById("goalCurrent");

    if (!titleInput || !targetInput || !currentInput) {
        showToast("❌ โครงสร้างช่องกรอกใน Modal ไม่สมบูรณ์", "danger");
        return;
    }

    const titleValue = titleInput.value.trim();
    const targetValue = Number(targetInput.value);
    const currentValue = Number(currentInput.value);
    if (titleValue === "" && targetInput.value === "") {
        if (!confirm("ต้องการลบข้อมูลเป้าหมายออมเงินทั้งหมดใช่ไหมครับ?")) return;

        const targetsToDelete = data.filter(x => x.type === "config_goal");

        if (targetsToDelete.length === 0) {
            showToast("💡 ไม่มีข้อมูลเป้าหมายให้ลบอยู่แล้วครับเสี่ย", "info");
            return;
        }

        try {
            showToast("⏳ กำลังลบข้อมูลเป้าหมายออกจาก Sheets...", "info");
            
            const modalEl = document.getElementById('goalModal');
            const modalObj = bootstrap.Modal.getInstance(modalEl);
            if (modalObj) modalObj.hide();

            for (const item of targetsToDelete) {
                await fetch(GAS_URL, {
                    method: "POST",
                    body: JSON.stringify({ action: "delete", id: item.id })
                });
            }
            showToast("🗑️ ลบข้อมูลเป้าหมายเรียบร้อยแล้วครับเสี่ย!", "success");
            loadData();
        } catch (err) {
            console.error(err);
            showToast("❌ ไม่สามารถลบข้อมูลจาก Cloud ได้", "danger");
        }
        return;
    }

    // -------------------------------------------------------------
    // การบันทึกเป้าหมายปกติ 
    // -------------------------------------------------------------
    if (titleValue === "") {
        showToast("⚠️ กรุณาระบุชื่อเป้าหมายด้วยครับเสี่ย", "warning");
        return;
    }
    if (!targetValue || targetValue <= 0) {
        showToast("⚠️ กรุณาระบุจำนวนเงินเป้าหมายที่มากกว่า 0 บาท", "warning");
        return;
    }
    const goalItem = {
        action: "add",
        id: "CONFIG_GOAL_" + Date.now(),
        datetime: new Date().toLocaleString("sv-SE", { timeZone: "Asia/Bangkok" }),
        type: "config_goal", 
        category: "🎯 เป้าหมาย",
        amount: targetValue,         
        entryPrice: currentValue,    
        note: titleValue       
    };

    try {
        showToast("⏳ กำลังบันทึกเป้าหมายลงคลาวด์ Sheets...", "info");
        const modalEl = document.getElementById('goalModal');
        const modalObj = bootstrap.Modal.getInstance(modalEl);
        if (modalObj) modalObj.hide();

        // ส่งข้ามฝั่งไปที่ Google Apps Script
        await fetch(GAS_URL, {
            method: "POST",
            body: JSON.stringify(goalItem)
        });
        titleInput.value = "";
        targetInput.value = "";
        currentInput.value = "0";

        showToast("🎉 สร้างเป้าหมายให้เสี่ยสำเร็จแล้ว!", "success");
        loadData();
    } catch (err) {
        console.error(err);
        showToast("❌ ไม่สามารถเชื่อมต่อระบบหลังบ้านเพื่อบันทึกเป้าหมายได้", "danger");
    }
    
    
}
loadData();
