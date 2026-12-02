METUBE MUSIC LIBRARY 2.0
========================

FILES
- music.html : cấu trúc trang.
- music.css  : giao diện và responsive.
- music.js   : tìm kiếm, thêm/sửa/xóa, yêu thích, phát YouTube, lưu dữ liệu.

CHAY TREN MAY TINH
1. Giữ music.html, music.css và music.js trong cùng một thư mục.
2. Mở music.html bằng trình duyệt hoặc dùng Live Server trong VS Code.
3. Không cần cài Node.js hay backend.

DANG LEN GITHUB PAGES
1. Upload cả 3 file vào cùng một thư mục trong repository GitHub.
2. Nếu muốn dùng làm trang chủ repository, hãy đổi tên music.html thành index.html.
3. Vào Settings > Pages.
4. Chọn Deploy from a branch, branch main, folder / (root), rồi Save.
5. Mở URL GitHub Pages để kiểm tra.

LƯU Y
- Danh sách được lưu bằng LocalStorage trên trình duyệt và thiết bị đang sử dụng.
- LocalStorage không tự đồng bộ giữa các người dùng hoặc thiết bị.
- Dùng nút Xuất dữ liệu để sao lưu JSON; nút Nhập dữ liệu để khôi phục.
- Video YouTube được nhúng từ YouTube. Một số video có thể không cho phép phát nhúng hoặc có thể bị giới hạn theo khu vực/tài khoản.
- Google Fonts cần Internet; nếu không tải được, trang sẽ dùng font hệ thống.
