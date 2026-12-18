# Website vòng quay may mắn

Website có giao diện tối giản, đăng ký/đăng nhập email, mỗi tài khoản một lượt, chủ web chỉnh phần thưởng/trọng số/màu, xem tối đa 100 lượt quay gần nhất. Kết quả được chọn ở Cloud Function phía máy chủ để người chơi không tự sửa kết quả bằng trình duyệt.

## 1. Tạo Firebase project
1. Tạo một project Firebase mới.
2. Thêm ứng dụng Web trong Project settings > General > Your apps và chép `firebaseConfig` vào `public/app.js`.
3. Authentication > Sign-in method: bật **Email/Password**.
4. Firestore Database: tạo database.
5. Nên bật thanh toán Blaze cho Cloud Functions khi Firebase yêu cầu. Cloud Functions không đảm bảo hoạt động trên Spark miễn phí.

## 2. Cài công cụ và triển khai
Cài Node.js LTS và Firebase CLI:
```bash
npm install -g firebase-tools
firebase login
firebase use --add
```
Chọn project mới của bạn. Sau đó tại thư mục dự án:
```bash
cd functions
npm install
cd ..
firebase deploy --only firestore:rules,functions,hosting
```
Nếu CLI yêu cầu bật API hoặc nâng cấp gói để triển khai Functions, làm theo hướng dẫn Firebase.

## 3. Tạo tài khoản chủ web
1. Mở website sau khi deploy, tạo tài khoản bằng email của bạn.
2. Trong Firebase Console > Project settings > Service accounts, tạo private key cho service account. **Không tải file này lên GitHub hoặc gửi cho người khác.**
3. Trên máy tính cá nhân, cài Firebase Admin SDK trong thư mục dự án:
```bash
npm install firebase-admin
```
4. Đặt biến môi trường `GOOGLE_APPLICATION_CREDENTIALS` trỏ đến file JSON vừa tải.
   - PowerShell:
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\duong-dan\service-account.json"
node scripts/set-admin.js email-cua-ban@example.com
```
5. Đăng xuất rồi đăng nhập lại website. Tab **Quản trị** sẽ xuất hiện.

## 4. Cấu hình vòng quay
Trong tab Quản trị, thêm/sửa/xóa phần thưởng, nhập trọng số lớn hơn 0 và chọn màu, sau đó nhấn **Lưu cấu hình**.
Trọng số được quy đổi thành xác suất tương đối. Ví dụ 1, 5, 14, 80 tương ứng 1%, 5%, 14%, 80%.

## Lưu ý quan trọng
- Mỗi tài khoản Firebase chỉ có một lượt quay; dữ liệu lượt quay được lưu theo UID tài khoản.
- Không thể bảo đảm “mỗi con người chỉ một lần” nếu họ tạo nhiều tài khoản khác nhau. Muốn hạn chế điều này cần thêm xác minh danh tính/mã tham gia duy nhất.
- Người chơi phải đăng nhập để quay. Chủ web không thể tự sửa lịch sử từ giao diện.
- Đây là bộ mã nguồn triển khai, chưa phải website đã được đưa lên mạng: cần tạo Firebase project, dán cấu hình và deploy bằng tài khoản của bạn.
- Không chia sẻ service-account JSON, mật khẩu, hoặc quyền quản trị Firebase.
