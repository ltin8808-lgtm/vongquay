// Chạy một lần trên máy chủ/quản trị của bạn sau khi tạo tài khoản chủ web.
// Cách dùng: node scripts/set-admin.js EMAIL
// Yêu cầu: đặt biến môi trường GOOGLE_APPLICATION_CREDENTIALS trỏ tới service-account JSON.
const admin = require("firebase-admin");
const email = process.argv[2];
if (!email) throw new Error("Cách dùng: node scripts/set-admin.js EMAIL");
admin.initializeApp();
(async () => {
  const user = await admin.auth().getUserByEmail(email);
  await admin.auth().setCustomUserClaims(user.uid, { admin: true });
  console.log("Đã cấp quyền quản trị cho:", email);
  process.exit(0);
})().catch(err => { console.error(err); process.exit(1); });