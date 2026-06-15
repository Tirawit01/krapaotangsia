function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Data");
  const values = sheet.getDataRange().getValues();
  const result = [];

  for (let i = 1; i < values.length; i++) {
    result.push({
      id: values[i][0],
      datetime: Utilities.formatDate(
        new Date(values[i][1]),
        "Asia/Bangkok",
        "yyyy-MM-dd HH:mm:ss"
      ),
      type: values[i][2],
      category: values[i][3],
      amount: values[i][4],
      note: values[i][5]
    });
  }

  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Data");
  const body = JSON.parse(e.postData.contents);

  // เวลาไทย (GMT+7)
  const thaiTime = Utilities.formatDate(
    new Date(),
    "Asia/Bangkok",
    "yyyy-MM-dd HH:mm:ss"
  );

  // เพิ่มข้อมูล
  if (body.action === "add") {
    sheet.appendRow([
      body.id,
      thaiTime,
      body.type,
      body.category,
      body.amount,
      body.note
    ]);
  }

  // แก้ไขข้อมูล
  if (body.action === "update") {
    const values = sheet.getDataRange().getValues();

    for (let i = 2; i <= values.length; i++) {
      if (values[i - 1][0] == body.id) {
        sheet.getRange(i, 2, 1, 5).setValues([[
          thaiTime,
          body.type,
          body.category,
          body.amount,
          body.note
        ]]);
        break;
      }
    }
  }

  // ลบข้อมูล
  if (body.action === "delete") {
    const values = sheet.getDataRange().getValues();

    for (let i = values.length; i >= 2; i--) {
      if (values[i - 1][0] == body.id) {
        sheet.deleteRow(i);
        break;
      }
    }
  }

  return ContentService
    .createTextOutput(JSON.stringify({ success: true }))
    .setMimeType(ContentService.MimeType.JSON);
}