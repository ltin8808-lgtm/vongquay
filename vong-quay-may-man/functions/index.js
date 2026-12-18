const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { randomInt } = require("node:crypto");

initializeApp();
const db = getFirestore();

exports.spinOnce = onCall({ region: "asia-southeast1", enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Bạn cần đăng nhập để quay.");
  const uid = request.auth.uid;
  const spinRef = db.collection("spins").doc(uid);
  const settingsRef = db.collection("settings").doc("wheel");

  const result = await db.runTransaction(async (tx) => {
    const [spinSnap, settingsSnap] = await Promise.all([tx.get(spinRef), tx.get(settingsRef)]);
    if (spinSnap.exists) throw new HttpsError("already-exists", "Tài khoản này đã sử dụng lượt quay.");
    if (!settingsSnap.exists) throw new HttpsError("failed-precondition", "Chủ chương trình chưa thiết lập phần thưởng.");

    const prizes = settingsSnap.data().prizes || [];
    if (!prizes.length || prizes.some(p => !p.name || !Number.isFinite(p.weight) || p.weight <= 0))
      throw new HttpsError("failed-precondition", "Cấu hình phần thưởng không hợp lệ.");

    const total = prizes.reduce((sum, p) => sum + Math.round(p.weight * 100), 0);
    if (!Number.isSafeInteger(total) || total <= 0) throw new HttpsError("failed-precondition", "Tổng trọng số không hợp lệ.");
    let ticket = randomInt(total);
    let chosen = prizes[prizes.length - 1];
    for (const p of prizes) {
      ticket -= Math.round(p.weight * 100);
      if (ticket < 0) { chosen = p; break; }
    }

    tx.create(spinRef, {
      uid, email: request.auth.token.email || "",
      prizeId: chosen.id, prizeName: chosen.name,
      createdAt: FieldValue.serverTimestamp()
    });
    return { id: chosen.id, name: chosen.name, color: chosen.color || "#737d8b" };
  });
  return { prize: result };
});
