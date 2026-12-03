'use strict';

// Firebase Web SDK (browser modules). Keep these imports on the same SDK version.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';

// 1) Replace every value below with the exact Web app config from Firebase Console.
const firebaseConfig = {
  apiKey: 'AIzaSyAwZwV2ZVf3hekYUmvkTp40htSQuYqkv6U',
  authDomain: 'metube-2-0.firebaseapp.com',
  projectId: 'metube-2-0',
  storageBucket: 'metube-2-0.firebasestorage.app',
  messagingSenderId: '483085297979',
  appId: '1:483085297979:web:c136c2b3e7b096c1aeaf1e'
};

const requiredConfigKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];
const firebaseConfigReady = requiredConfigKeys.every((key) => {
  const value = firebaseConfig[key];
  return typeof value === 'string' && value.trim() && !value.startsWith('YOUR_');
});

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

function showMessage(message, type = 'info') {
  formMessage.textContent = message;
  formMessage.dataset.type = type;
  formMessage.hidden = false;
}

function clearMessage() {
  formMessage.textContent = '';
  formMessage.hidden = true;
  delete formMessage.dataset.type;
}

function setBusy(form, busy, busyLabel) {
  const button = form.querySelector('button[type="submit"]');
  if (!button) return;
  if (busy) {
    button.dataset.originalText = button.textContent;
    button.textContent = busyLabel;
  } else if (button.dataset.originalText) {
    button.textContent = button.dataset.originalText;
    delete button.dataset.originalText;
  }
  button.disabled = busy;
  button.setAttribute('aria-busy', String(busy));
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

// Show/hide password controls.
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

// Theme preference only; no password or authentication data is stored here.
function applyTheme(theme) {
  body.dataset.theme = theme;
  themeIcon.textContent = theme === 'light' ? '☾' : '☼';
  themeToggle.setAttribute(
    'aria-label',
    theme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'
  );
}

let savedTheme = 'dark';
try {
  savedTheme = localStorage.getItem('metube-auth-theme') || 'dark';
} catch (error) {
  // Continue without remembering the theme if storage is unavailable.
}
applyTheme(savedTheme === 'light' ? 'light' : 'dark');

themeToggle.addEventListener('click', () => {
  const nextTheme = body.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
  try {
    localStorage.setItem('metube-auth-theme', nextTheme);
  } catch (error) {
    showMessage('Không thể lưu giao diện trên trình duyệt này, nhưng bạn vẫn có thể đổi giao diện trong phiên hiện tại.');
  }
});

function getErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.',
    'auth/invalid-email': 'Địa chỉ email không hợp lệ.',
    'auth/weak-password': 'Mật khẩu chưa đáp ứng yêu cầu bảo mật của Firebase.',
    'auth/invalid-credential': 'Email hoặc mật khẩu không chính xác.',
    'auth/user-not-found': 'Không tìm thấy tài khoản với email này.',
    'auth/wrong-password': 'Mật khẩu không chính xác.',
    'auth/user-disabled': 'Tài khoản này đã bị vô hiệu hóa.',
    'auth/too-many-requests': 'Có quá nhiều lần thử. Hãy đợi một lúc rồi thử lại.',
    'auth/network-request-failed': 'Không thể kết nối Firebase. Hãy kiểm tra mạng.',
    'auth/operation-not-allowed': 'Bạn chưa bật Email/Password trong Firebase Authentication.',
    'auth/invalid-api-key': 'Firebase API key không hợp lệ. Hãy kiểm tra Firebase Config.',
    'auth/unauthorized-domain': 'Tên miền website chưa được thêm vào Authorized domains trong Firebase.',
    'auth/configuration-not-found': 'Firebase Authentication chưa được cấu hình đúng trong Console.'
  };
  return messages[error?.code] || `Không thể hoàn tất thao tác (${error?.code || 'unknown'}). Kiểm tra Console để biết chi tiết.`;
}

function ensureFirebaseConfig() {
  if (!firebaseConfigReady) {
    showMessage('Bạn chưa thay Firebase Config mẫu. Mở Auth.js và dán cấu hình Web app thật từ Firebase Console vào firebaseConfig.');
    return false;
  }
  return true;
}

// Firebase initialization is performed only after the page controls are ready.
let auth = null;
if (firebaseConfigReady) {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    auth.languageCode = 'vi';
    onAuthStateChanged(auth, (user) => {
      if (user) {
        console.info('Metube: đã có phiên đăng nhập.', { uid: user.uid, email: user.email });
      } else {
        console.info('Metube: chưa đăng nhập.');
      }
    });
  } catch (error) {
    console.error('Firebase initialization error:', error);
    showMessage('Không khởi tạo được Firebase. Hãy kiểm tra cấu hình trong Auth.js và Console.');
  }
} else {
  showMessage('Auth đã tải. Bạn cần thay Firebase Config mẫu bằng cấu hình dự án của mình trước khi đăng ký/đăng nhập.');
}

// Register with email and password.
registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();
  if (!registerForm.reportValidity()) return;
  if (!ensureFirebaseConfig() || !auth) return;

  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value;
  const confirmation = document.getElementById('confirmPassword').value;

  if (!name) return showMessage('Vui lòng nhập tên hiển thị.');
  if (password.length < 8) return showMessage('Mật khẩu cần có ít nhất 8 ký tự.');
  if (password !== confirmation) return showMessage('Mật khẩu nhập lại chưa khớp.');

  setBusy(registerForm, true, 'Đang tạo tài khoản...');
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });
    showMessage('Tạo tài khoản thành công. Đang chuyển về trang chủ...', 'success');
    window.setTimeout(() => { window.location.assign('../index.html'); }, 900);
  } catch (error) {
    console.error('Register error:', error);
    showMessage(getErrorMessage(error));
  } finally {
    setBusy(registerForm, false);
  }
});

// Sign in with email and password.
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();
  if (!loginForm.reportValidity()) return;
  if (!ensureFirebaseConfig() || !auth) return;

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  setBusy(loginForm, true, 'Đang đăng nhập...');
  try {
    await signInWithEmailAndPassword(auth, email, password);
    showMessage('Đăng nhập thành công. Đang chuyển về trang chủ...', 'success');
    window.setTimeout(() => { window.location.assign('../index.html'); }, 900);
  } catch (error) {
    console.error('Login error:', error);
    showMessage(getErrorMessage(error));
  } finally {
    setBusy(loginForm, false);
  }
});

// Send password-reset email.
document.getElementById('forgotPassword').addEventListener('click', async () => {
  clearMessage();
  if (!ensureFirebaseConfig() || !auth) return;

  const email = document.getElementById('loginEmail').value.trim();
  if (!email) {
    showMessage('Nhập email vào ô Email trước, sau đó nhấn Quên mật khẩu.');
    document.getElementById('loginEmail').focus();
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showMessage('Nếu email hợp lệ, hướng dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư của bạn.', 'success');
  } catch (error) {
    console.error('Password reset error:', error);
    showMessage(getErrorMessage(error));
  }
});

document.getElementById('currentYear').textContent = new Date().getFullYear();
