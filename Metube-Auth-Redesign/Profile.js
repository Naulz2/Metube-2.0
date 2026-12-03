'use strict';

// Keep Firebase SDK versions identical across Auth.js, Profile.js and other pages.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

// Replace this object with the EXACT firebaseConfig already used by your working Auth.js.
const firebaseConfig = {
  apiKey: 'AIzaSyAwZwV2ZVf3hekYUmvkTp40htSQuYqkv6U',
  authDomain: 'metube-2-0.firebaseapp.com',
  projectId: 'metube-2-0',
  storageBucket: 'metube-2-0.firebasestorage.app',
  messagingSenderId: '483085297979',
  appId: '1:483085297979:web:c136c2b3e7b096c1aeaf1e'
};

const requiredConfigKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];
const configReady = requiredConfigKeys.every((key) => {
  const value = firebaseConfig[key];
  return typeof value === 'string' && value.trim() && !value.startsWith('YOUR_');
});

const $ = (id) => document.getElementById(id);
const messageBox = $('profileMessage');
const saveButton = $('saveProfile');
const resetButton = $('resetPassword');
const verifyButton = $('sendVerification');
const logoutButton = $('logoutButton');

function showMessage(message, type = 'success') {
  messageBox.textContent = message;
  messageBox.dataset.type = type;
  messageBox.hidden = false;
}

function clearMessage() {
  messageBox.textContent = '';
  messageBox.hidden = true;
  delete messageBox.dataset.type;
}

function friendlyError(error) {
  const code = error?.code || '';
  const known = {
    'permission-denied': 'Firestore từ chối thao tác. Hãy kiểm tra Firestore Security Rules.',
    'unavailable': 'Firestore hiện không khả dụng. Kiểm tra kết nối mạng rồi thử lại.',
    'auth/requires-recent-login': 'Vì lý do bảo mật, hãy đăng nhập lại rồi thử thao tác này.',
    'auth/too-many-requests': 'Bạn đã thử quá nhiều lần. Hãy thử lại sau.',
    'auth/network-request-failed': 'Không thể kết nối mạng. Hãy kiểm tra Internet.'
  };
  return known[code] || error?.message || 'Đã xảy ra lỗi. Vui lòng thử lại.';
}

if (!configReady) {
  showMessage('Chưa điền Firebase Config. Hãy sao chép đúng cấu hình từ Auth.js đang hoạt động vào Profile.js.', 'error');
  saveButton.disabled = true;
  resetButton.disabled = true;
  verifyButton.disabled = true;
  logoutButton.disabled = true;
} else {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  auth.languageCode = 'vi';

  let currentProfileRef = null;
  let activeUser = null;

  function fallbackName(user) {
    return user.displayName || user.email?.split('@')[0] || 'Thành viên Metube';
  }

  function renderProfile(user, profileData = {}) {
    const displayName = profileData.displayName || fallbackName(user);
    $('profileName').textContent = displayName;
    $('profileEmail').textContent = user.email || 'Không có email';
    $('displayName').value = displayName;
    $('detailEmail').textContent = user.email || '—';
    $('userUid').textContent = user.uid;
    $('profileAvatar').textContent = displayName.trim().charAt(0).toUpperCase() || 'M';
    $('emailVerified').textContent = user.emailVerified ? 'Đã xác minh' : 'Chưa xác minh';
    $('accountStatus').textContent = 'Đang đăng nhập';
    $('memberSince').textContent = user.metadata?.creationTime
      ? `Thành viên từ ${new Date(user.metadata.creationTime).toLocaleDateString('vi-VN')}`
      : 'Thành viên Metube';
    verifyButton.hidden = Boolean(user.emailVerified);
  }

  async function loadOrCreateProfile(user) {
    currentProfileRef = doc(db, 'users', user.uid);
    $('firestoreStatus').textContent = 'Đang tải…';

    const snapshot = await getDoc(currentProfileRef);
    if (!snapshot.exists()) {
      const initialName = fallbackName(user);
      await setDoc(currentProfileRef, {
        uid: user.uid,
        displayName: initialName,
        email: user.email || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      $('firestoreStatus').textContent = 'Đã tạo hồ sơ';
      return { displayName: initialName, email: user.email || '' };
    }

    const profileData = snapshot.data();
    // Keep the profile email aligned if the user changed their Firebase Auth email elsewhere.
    if ((profileData.email || '') !== (user.email || '')) {
      await updateDoc(currentProfileRef, {
        email: user.email || '',
        updatedAt: serverTimestamp()
      });
      profileData.email = user.email || '';
    }
    $('firestoreStatus').textContent = 'Đã đồng bộ';
    return profileData;
  }

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.replace('./Auth.html');
      return;
    }

    activeUser = user;
    try {
      const profileData = await loadOrCreateProfile(user);
      renderProfile(user, profileData);
    } catch (error) {
      console.error('Load Firestore profile failed:', error);
      $('firestoreStatus').textContent = 'Chưa đồng bộ';
      renderProfile(user);
      showMessage(friendlyError(error), 'error');
    }
  });

  $('profileForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    clearMessage();
    const user = auth.currentUser;
    const newName = $('displayName').value.trim();

    if (!user || !currentProfileRef) {
      showMessage('Phiên đăng nhập chưa sẵn sàng. Hãy tải lại trang.', 'error');
      return;
    }
    if (newName.length < 2 || newName.length > 40) {
      showMessage('Tên hiển thị phải có từ 2 đến 40 ký tự.', 'error');
      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Đang lưu…';
    try {
      await updateProfile(user, { displayName: newName });
      await updateDoc(currentProfileRef, {
        displayName: newName,
        updatedAt: serverTimestamp()
      });
      await user.reload();
      renderProfile(auth.currentUser, { displayName: newName, email: user.email || '' });
      $('firestoreStatus').textContent = 'Đã đồng bộ';
      showMessage('Đã cập nhật tên trên Firebase Authentication và Cloud Firestore.');
    } catch (error) {
      console.error('Update profile failed:', error);
      showMessage(friendlyError(error), 'error');
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = 'Lưu thay đổi';
    }
  });

  resetButton.addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user?.email) {
      showMessage('Không tìm thấy email của tài khoản.', 'error');
      return;
    }
    resetButton.disabled = true;
    try {
      await sendPasswordResetEmail(auth, user.email);
      showMessage('Đã gửi hướng dẫn đặt lại mật khẩu đến email của bạn.');
    } catch (error) {
      console.error('Password reset failed:', error);
      showMessage(friendlyError(error), 'error');
    } finally {
      resetButton.disabled = false;
    }
  });

  verifyButton.addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user) return;
    verifyButton.disabled = true;
    try {
      await sendEmailVerification(user);
      showMessage('Đã gửi email xác minh. Hãy kiểm tra hộp thư đến và thư rác.');
    } catch (error) {
      console.error('Email verification failed:', error);
      showMessage(friendlyError(error), 'error');
    } finally {
      verifyButton.disabled = false;
    }
  });

  logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    try {
      await signOut(auth);
      window.location.replace('../index.html');
    } catch (error) {
      console.error('Sign out failed:', error);
      showMessage(friendlyError(error), 'error');
      logoutButton.disabled = false;
    }
  });
}

// Theme setting is a visual preference only; no password or account secret is stored here.
const themeToggle = $('themeToggle');
function applyTheme(theme) {
  document.body.dataset.theme = theme;
  themeToggle.textContent = theme === 'light' ? '☾' : '☼';
  themeToggle.setAttribute('aria-label', theme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng');
}
let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('metube-auth-theme') || 'dark'; } catch (_) {}
applyTheme(savedTheme === 'light' ? 'light' : 'dark');
themeToggle.addEventListener('click', () => {
  const nextTheme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
  try { localStorage.setItem('metube-auth-theme', nextTheme); } catch (_) {}
});
$('currentYear').textContent = new Date().getFullYear();
