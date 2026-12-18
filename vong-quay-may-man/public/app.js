
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

// UID tài khoản quản trị
const ADMIN_UID = "cajMXqEF55YHAsK1OPTbOMMGnRy1";

const firebaseConfig = {
  apiKey: "AIzaSyAVIhqGn1Yd1KmHct6wrKmzSyzBfqvav_w",
  authDomain: "vong-1636e.firebaseapp.com",
  projectId: "vong-1636e",
  storageBucket: "vong-1636e.firebasestorage.app",
  messagingSenderId: "963734357740",
  appId: "1:963734357740:web:67b651fb5bae77cce7c7c9",
  measurementId: "G-GK8V17T3QC"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = id => document.getElementById(id);

let currentUser = null;
let isAdmin = false;
let prizes = [];
let alreadySpun = false;
let rotation = 0;

function message(id, text, type = "") {
  const el = $(id);
  el.textContent = text;
  el.className = "message " + type;
}

function show(id, yes = true) {
  $(id).classList.toggle("hidden", !yes);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// Đăng nhập
$("auth-form").addEventListener("submit", async e => {
  e.preventDefault();
  message("auth-message", "Đang đăng nhập…");

  try {
    await signInWithEmailAndPassword(
      auth,
      $("email").value.trim(),
      $("password").value
    );
  } catch (err) {
    message("auth-message", friendlyError(err), "error");
  }
});

// Đăng ký
$("register-btn").addEventListener("click", async () => {
  message("auth-message", "Đang tạo tài khoản…");

  try {
    await createUserWithEmailAndPassword(
      auth,
      $("email").value.trim(),
      $("password").value
    );
  } catch (err) {
    message("auth-message", friendlyError(err), "error");
  }
});

// Đăng xuất
$("logout-btn").addEventListener("click", () => signOut(auth));

function friendlyError(err) {
  const map = {
    "auth/invalid-email": "Email không hợp lệ.",
    "auth/email-already-in-use": "Email này đã được đăng ký.",
    "auth/weak-password": "Mật khẩu cần ít nhất 6 ký tự.",
    "auth/invalid-credential": "Email hoặc mật khẩu không đúng.",
    "auth/operation-not-allowed": "Chưa bật đăng nhập Email/Mật khẩu."
  };

  return map[err.code] || err.message || "Có lỗi xảy ra.";
}

// Kiểm tra tài khoản
onAuthStateChanged(auth, async user => {
  currentUser = user;

  show("auth-panel", !user);
  show("app-panel", !!user);
  show("logout-btn", !!user);

  $("user-label").textContent = user ? user.email : "Chưa đăng nhập";

  if (!user) return;

  isAdmin = user.uid === ADMIN_UID;
  show("admin-tab", isAdmin);

  try {
    await loadPrizes();
    await loadMySpin();
  } catch (err) {
    message("spin-status", err.message || "Không tải được dữ liệu.", "error");
  }
});

// Tải phần thưởng
async function loadPrizes() {
  const snap = await getDoc(doc(db, "settings", "wheel"));

  prizes = snap.exists() ? snap.data().prizes || [] : [];
  drawWheel(prizes);
}

// Kiểm tra người chơi đã quay chưa
async function loadMySpin() {
  const snap = await getDoc(doc(db, "spins", currentUser.uid));

  alreadySpun = snap.exists();

  $("spin-btn").disabled = alreadySpun || prizes.length === 0;

  if (alreadySpun) {
    const d = snap.data();

    message("spin-status", "Bạn đã sử dụng lượt quay của mình.");
    $("result-name").textContent = d.prizeName || "";
    $("result-time").textContent =
      d.createdAt?.toDate?.().toLocaleString("vi-VN") || "";

    show("result-card");
  } else {
    message(
      "spin-status",
      prizes.length
        ? "Bạn có một lượt quay."
        : "Chủ chương trình chưa thiết lập phần thưởng."
    );

    show("result-card", false);
  }
}

// Vẽ vòng quay
function drawWheel(items) {
  const canvas = $("wheel");
  const ctx = canvas.getContext("2d");
  const cx = 310, cy = 310, r = 292;

  ctx.clearRect(0, 0, 620, 620);

  if (!items.length) {
    ctx.fillStyle = "#e5e7eb";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#555";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CHƯA CÓ PHẦN THƯỞNG", cx, cy);
    return;
  }

  const slice = Math.PI * 2 / items.length;

  items.forEach((p, i) => {
    const start = -Math.PI / 2 + i * slice;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, start + slice);
    ctx.closePath();

    ctx.fillStyle = p.color || "#87909c";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + slice / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${items.length > 8 ? 15 : 19}px sans-serif`;

    let name = String(p.name || "Phần thưởng");
    if (name.length > 18) name = name.slice(0, 17) + "…";

    ctx.shadowColor = "#0005";
    ctx.shadowBlur = 3;
    ctx.fillText(name, r - 22, 7);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 8;
  ctx.stroke();
}

// Chọn phần thưởng theo trọng số
function choosePrize(items) {
  const total = items.reduce((sum, p) => sum + Number(p.weight), 0);

  if (!total || !Number.isFinite(total)) {
    throw new Error("Trọng số phần thưởng không hợp lệ.");
  }

  let random = Math.random() * total;

  for (const prize of items) {
    random -= Number(prize.weight);
    if (random < 0) return prize;
  }

  return items[items.length - 1];
}

// Quay và ghi nhận kết quả
$("spin-btn").addEventListener("click", async () => {
  if (alreadySpun || !currentUser || !prizes.length) return;

  $("spin-btn").disabled = true;
  message("spin-status", "Đang quay…");

  try {
    const prize = choosePrize(prizes);
    const spinRef = doc(db, "spins", currentUser.uid);

    // Giao dịch giúp ngăn tạo hai kết quả cho cùng tài khoản
    await runTransaction(db, async transaction => {
      const existing = await transaction.get(spinRef);

      if (existing.exists()) {
        throw new Error("Tài khoản này đã sử dụng lượt quay.");
      }

      transaction.set(spinRef, {
        uid: currentUser.uid,
        email: currentUser.email || "",
        prizeId: String(prize.id || ""),
        prizeName: String(prize.name),
        createdAt: serverTimestamp()
      });
    });

    const index = prizes.findIndex(p => p === prize);
    const slice = 360 / prizes.length;
    const center = index * slice + slice / 2;
    const target = 360 * 6 + (90 - center + 360) % 360;

    rotation += target;
    $("wheel").style.transform = `rotate(${rotation}deg)`;

    setTimeout(async () => {
      alreadySpun = true;

      $("result-name").textContent = prize.name;
      $("result-time").textContent = new Date().toLocaleString("vi-VN");

      show("result-card");
      message("spin-status", "Lượt quay đã được ghi nhận.", "success");
      $("spin-btn").disabled = true;
    }, 5100);

  } catch (err) {
    message("spin-status", err.message || "Không thể quay.", "error");
    await loadMySpin();
  }
});

// Chuyển tab
document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", async () => {
    document.querySelectorAll(".tab").forEach(b =>
      b.classList.toggle("active", b === btn)
    );

    show("play-view", btn.dataset.tab === "play");
    show("admin-view", btn.dataset.tab === "admin");

    if (btn.dataset.tab === "admin" && isAdmin) {
      await loadAdmin();
    }
  });
});

// Hiển thị danh sách phần thưởng trong quản trị
function renderPrizeRows(items) {
  $("prize-rows").innerHTML = items.map((p, i) => `
    <tr data-index="${i}">
      <td>
        <input class="prize-name" aria-label="Tên phần thưởng"
          value="${escapeHtml(p.name || "")}">
      </td>
      <td>
        <input class="weight-input" type="number" min="0" step="0.01"
          value="${Number(p.weight)}" aria-label="Trọng số">
      </td>
      <td>
        <input class="color-input" type="color"
          value="${/^#[0-9a-f]{6}$/i.test(p.color || "") ? p.color : "#737d8b"}"
          aria-label="Màu">
      </td>
      <td>
        <button class="delete-btn" type="button">Xóa</button>
      </td>
    </tr>
  `).join("");

  $("prize-rows").querySelectorAll(".delete-btn").forEach(b => {
    b.addEventListener("click", () => b.closest("tr").remove());
  });
}

function readPrizeRows() {
  return [...$("prize-rows").querySelectorAll("tr")].map((tr, i) => ({
    id: "p" + (i + 1),
    name: tr.querySelector(".prize-name").value.trim(),
    weight: Number(tr.querySelector(".weight-input").value),
    color: tr.querySelector(".color-input").value
  }));
}

// Tải trang quản trị và lịch sử
async function loadAdmin() {
  if (!isAdmin) return;

  await loadPrizes();
  renderPrizeRows(prizes);

  const q = query(
    collection(db, "spins"),
    orderBy("createdAt", "desc"),
    limit(100)
  );

  const snap = await getDocs(q);

  $("history-rows").innerHTML = snap.empty
    ? '<tr><td colspan="3" class="muted">Chưa có lượt quay.</td></tr>'
    : snap.docs.map(d => {
        const x = d.data();

        return `
          <tr>
            <td>${escapeHtml(x.email || "")}</td>
            <td>${escapeHtml(x.prizeName || "")}</td>
            <td>${x.createdAt?.toDate?.().toLocaleString("vi-VN") || ""}</td>
          </tr>
        `;
      }).join("");
}

// Thêm phần thưởng
$("add-prize").addEventListener("click", () => {
  const items = readPrizeRows();

  items.push({
    name: "Phần thưởng mới",
    weight: 1,
    color: "#737d8b"
  });

  renderPrizeRows(items);
});

// Lưu cấu hình
$("save-prizes").addEventListener("click", async () => {
  if (!isAdmin) return;

  try {
    const items = readPrizeRows();

    if (
      !items.length ||
      items.some(p =>
        !p.name ||
        !Number.isFinite(p.weight) ||
        p.weight <= 0
      )
    ) {
      throw new Error("Mỗi phần thưởng cần tên và trọng số lớn hơn 0.");
    }

    await setDoc(doc(db, "settings", "wheel"), {
      prizes: items,
      updatedAt: new Date()
    });

    prizes = items;
    drawWheel(prizes);

    message("admin-message", "Đã lưu cấu hình vòng quay.", "success");
    await loadMySpin();

  } catch (err) {
    message("admin-message", err.message, "error");
  }
});

// Làm mới lịch sử
$("refresh-admin").addEventListener("click", loadAdmin);

