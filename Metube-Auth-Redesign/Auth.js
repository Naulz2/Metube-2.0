'use strict';

const body = document.body;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
const modeSwitch = document.querySelector('.mode-switch');
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const formTitle = document.getElementById('formTitle');
const formEyebrow = document.getElementById('formEyebrow');
const formSubtitle = document.getElementById('formSubtitle');
const formMessage = document.getElementById('formMessage');

function showMessage(message) {
  formMessage.textContent = message;
  formMessage.hidden = false;
}

function clearMessage() {
  formMessage.textContent = '';
  formMessage.hidden = true;
}

function setMode(mode) {
  const isRegister = mode === 'register';
  modeSwitch.dataset.mode = mode;
  loginForm.hidden = isRegister;
  registerForm.hidden = !isRegister;
  loginTab.classList.toggle('is-active', !isRegister);
  registerTab.classList.toggle('is-active', isRegister);
  loginTab.setAttribute('aria-selected', String(!isRegister));
  registerTab.setAttribute('aria-selected', String(isRegister));
  formEyebrow.textContent = isRegister ? 'BẮT ĐẦU HÀNH TRÌNH' : 'CHÀO MỪNG TRỞ LẠI';
  formTitle.textContent = isRegister ? 'Tạo tài khoản' : 'Đăng nhập';
  formSubtitle.textContent = isRegister
    ? 'Tạo hồ sơ Metube của bạn bằng email.'
    : 'Nhập thông tin tài khoản để tiếp tục.';
  clearMessage();
}

loginTab.addEventListener('click', () => setMode('login'));
registerTab.addEventListener('click', () => setMode('register'));

// Chuyển đổi hiện/ẩn mật khẩu. Mật khẩu không được lưu vào LocalStorage.
document.querySelectorAll('[data-password-target]').forEach((button) => {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.passwordTarget);
    if (!input) return;
    const shouldShow = input.type === 'password';
    input.type = shouldShow ? 'text' : 'password';
    button.textContent = shouldShow ? 'Ẩn' : 'Hiện';
    button.setAttribute('aria-label', shouldShow ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  });
});

// Giao diện sáng/tối được lưu riêng; không lưu thông tin đăng nhập.
function applyTheme(theme) {
  body.dataset.theme = theme;
  themeIcon.textContent = theme === 'light' ? '☾' : '☼';
  themeToggle.setAttribute('aria-label', theme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng');
}

let savedTheme = 'dark';
try {
  savedTheme = localStorage.getItem('metube-auth-theme') || 'dark';
} catch (error) {
  // Trang vẫn hoạt động nếu trình duyệt chặn LocalStorage.
}
applyTheme(savedTheme === 'light' ? 'light' : 'dark');

themeToggle.addEventListener('click', () => {
  const nextTheme = body.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
  try {
    localStorage.setItem('metube-auth-theme', nextTheme);
  } catch (error) {
    showMessage('Trình duyệt đang chặn lưu tùy chọn giao diện. Bạn vẫn có thể đổi giao diện trong phiên hiện tại.');
  }
});

// Đây là giao diện và kiểm tra biểu mẫu ở phía trình duyệt.
// Chưa kết nối Firebase/Supabase nên không tạo tài khoản hoặc đăng nhập thật.
loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  clearMessage();
  if (!loginForm.reportValidity()) return;
  showMessage('Giao diện đã nhận thông tin hợp lệ, nhưng Metube chưa kết nối dịch vụ xác thực. Không dùng mật khẩu thật trên bản demo này.');
});

registerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  clearMessage();
  if (!registerForm.reportValidity()) return;

  const password = document.getElementById('registerPassword').value;
  const confirmation = document.getElementById('confirmPassword').value;
  if (password.length < 8) {
    showMessage('Mật khẩu cần có ít nhất 8 ký tự.');
    return;
  }
  if (password !== confirmation) {
    showMessage('Mật khẩu nhập lại chưa khớp. Hãy kiểm tra lại.');
    return;
  }
  showMessage('Thông tin đã hợp lệ. Bước tạo tài khoản thật cần kết nối Firebase Authentication hoặc Supabase Auth. Mật khẩu không được lưu trên trình duyệt.');
});

document.getElementById('forgotPassword').addEventListener('click', () => {
  showMessage('Chức năng khôi phục mật khẩu sẽ hoạt động sau khi kết nối dịch vụ xác thực và email.');
});

document.getElementById('currentYear').textContent = new Date().getFullYear();
