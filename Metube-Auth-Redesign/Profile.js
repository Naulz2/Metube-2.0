import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  signOut
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';

// Copy the EXACT firebaseConfig object from your working Auth.js file.
const firebaseConfig = {
  apiKey: 'AIzaSyAwZwV2ZVf3hekYUmvkTp40htSQuYqkv6U',
  authDomain: 'metube-2-0.firebaseapp.com',
  projectId: 'metube-2-0',
  storageBucket: 'metube-2-0.firebasestorage.app',
  messagingSenderId: '483085297979',
  appId: '1:483085297979:web:c136c2b3e7b096c1aeaf1e'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = 'vi';

const $ = (id) => document.getElementById(id);
const profileMessage = $('profileMessage');
const nameForm = $('nameForm');
const saveNameButton = $('saveNameButton');
const resetPasswordButton = $('resetPasswordButton');
const logoutButton = $('logoutButton');

function showMessage(message, isError = false) {
  profileMessage.textContent = message;
  profileMessage.hidden = false;
  profileMessage.style.borderColor = isError ? 'var(--danger)' : 'var(--accent)';
}

function getDisplayName(user) {
  return user.displayName || (user.email ? user.email.split('@')[0] : 'Thành viên');
}

function renderUser(user) {
  const name = getDisplayName(user);
  $('profileName').textContent = name;
  $('profileEmail').textContent = user.email || 'Email không có sẵn';
  $('detailName').textContent = name;
  $('detailEmail').textContent = user.email || '—';
  $('detailUid').textContent = user.uid;
  $('profileAvatar').textContent = name.trim().charAt(0).toUpperCase() || 'M';
  $('displayNameInput').value = user.displayName || '';
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.replace('./Auth.html');
    return;
  }
  renderUser(user);
});

nameForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  profileMessage.hidden = true;

  const user = auth.currentUser;
  const newName = $('displayNameInput').value.trim();

  if (!user) {
    showMessage('Phiên đăng nhập không còn hợp lệ. Hãy đăng nhập lại.', true);
    return;
  }
  if (newName.length < 2) {
    showMessage('Tên hiển thị cần có ít nhất 2 ký tự.', true);
    return;
  }

  saveNameButton.disabled = true;
  try {
    await updateProfile(user, { displayName: newName });
    await user.reload();
    renderUser(auth.currentUser);
    showMessage('Đã cập nhật tên hiển thị thành công.');
  } catch (error) {
    console.error('Profile update error:', error);
    showMessage(error.message || 'Không thể cập nhật hồ sơ. Vui lòng thử lại.', true);
  } finally {
    saveNameButton.disabled = false;
  }
});

resetPasswordButton.addEventListener('click', async () => {
  const user = auth.currentUser;
  if (!user || !user.email) {
    showMessage('Không tìm thấy email của tài khoản.', true);
    return;
  }

  resetPasswordButton.disabled = true;
  try {
    await sendPasswordResetEmail(auth, user.email);
    showMessage('Nếu email hợp lệ, hướng dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư của bạn.');
  } catch (error) {
    console.error('Password reset error:', error);
    showMessage('Không gửi được email đặt lại mật khẩu. Hãy thử lại sau.', true);
  } finally {
    resetPasswordButton.disabled = false;
  }
});

logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;
  try {
    await signOut(auth);
    window.location.replace('../index.html');
  } catch (error) {
    console.error('Sign out error:', error);
    showMessage('Đăng xuất chưa thành công. Vui lòng thử lại.', true);
    logoutButton.disabled = false;
  }
});

// Theme preference is non-sensitive UI state only.
const themeToggle = $('themeToggle');
function setTheme(theme) {
  document.body.dataset.theme = theme;
  themeToggle.textContent = theme === 'light' ? '☾' : '☼';
}
let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('metube-auth-theme') || 'dark'; } catch (_) {}
setTheme(savedTheme === 'light' ? 'light' : 'dark');
themeToggle.addEventListener('click', () => {
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem('metube-auth-theme', next); } catch (_) {}
});

$('currentYear').textContent = new Date().getFullYear();
