
'use strict';

import { initializeApp } from
'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    updateProfile,
    onAuthStateChanged
} from
'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';


// ===================================
// 1. FIREBASE CONFIGURATION
// ===================================

const firebaseConfig = {
    // DÁN CẤU HÌNH FIREBASE THẬT CỦA BẠN VÀO ĐÂY

    apiKey: "AIzaSyAwZwV2ZVf3hekYUmvkTp40htSQuYqkv6U",
    authDomain: "metube-2-0.firebaseapp.com",
    projectId: "metube-2-0",
    storageBucket: "metube-2-0.firebasestorage.app",
    messagingSenderId: "483085297979",
    appId: "1:483085297979:web:c136c2b3e7b096c1aeaf1e"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);


// ===================================
// 2. GET HTML ELEMENTS
// ===================================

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


// ===================================
// 3. MESSAGE
// ===================================

function showMessage(message) {
    formMessage.textContent = message;
    formMessage.hidden = false;
}

function clearMessage() {
    formMessage.textContent = '';
    formMessage.hidden = true;
}


// ===================================
// 4. LOGIN / REGISTER TAB
// ===================================

function setMode(mode) {
    const isRegister = mode === 'register';

    modeSwitch.dataset.mode = mode;

    loginForm.hidden = isRegister;
    registerForm.hidden = !isRegister;

    loginTab.classList.toggle('is-active', !isRegister);
    registerTab.classList.toggle('is-active', isRegister);

    loginTab.setAttribute('aria-selected', String(!isRegister));
    registerTab.setAttribute('aria-selected', String(isRegister));

    formEyebrow.textContent = isRegister
        ? 'BẮT ĐẦU HÀNH TRÌNH'
        : 'CHÀO MỪNG TRỞ LẠI';

    formTitle.textContent = isRegister
        ? 'Tạo tài khoản'
        : 'Đăng nhập';

    formSubtitle.textContent = isRegister
        ? 'Tạo hồ sơ Metube của bạn bằng email.'
        : 'Nhập thông tin tài khoản để tiếp tục.';

    clearMessage();
}

loginTab.addEventListener('click', () => setMode('login'));
registerTab.addEventListener('click', () => setMode('register'));


// ===================================
// 5. SHOW / HIDE PASSWORD
// ===================================

document.querySelectorAll('[data-password-target]').forEach(button => {

    button.addEventListener('click', () => {

        const input = document.getElementById(
            button.dataset.passwordTarget
        );

        if (!input) return;

        const show = input.type === 'password';

        input.type = show ? 'text' : 'password';

        button.textContent = show ? 'Ẩn' : 'Hiện';

        button.setAttribute(
            'aria-label',
            show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'
        );
    });
});


// ===================================
// 6. LIGHT / DARK THEME
// ===================================

function applyTheme(theme) {

    body.dataset.theme = theme;

    themeIcon.textContent = theme === 'light' ? '☾' : '☼';

    themeToggle.setAttribute(
        'aria-label',
        theme === 'light'
            ? 'Chuyển sang giao diện tối'
            : 'Chuyển sang giao diện sáng'
    );
}

let savedTheme = 'dark';

try {
    savedTheme = localStorage.getItem('metube-auth-theme') || 'dark';
} catch (error) {
    console.warn('Không thể đọc tùy chọn giao diện.');
}

applyTheme(savedTheme === 'light' ? 'light' : 'dark');

themeToggle.addEventListener('click', () => {

    const nextTheme =
        body.dataset.theme === 'dark' ? 'light' : 'dark';

    applyTheme(nextTheme);

    try {
        localStorage.setItem('metube-auth-theme', nextTheme);
    } catch (error) {
        console.warn('Không thể lưu tùy chọn giao diện.');
    }
});


// ===================================
// 7. FIREBASE REGISTER
// ===================================

registerForm.addEventListener('submit', async (event) => {

    event.preventDefault();
    clearMessage();

    if (!registerForm.reportValidity()) return;

    const name = document
        .getElementById('registerName')
        .value.trim();

    const email = document
        .getElementById('registerEmail')
        .value.trim();

    const password = document
        .getElementById('registerPassword')
        .value;

    const confirmation = document
        .getElementById('confirmPassword')
        .value;

    if (password.length < 8) {
        showMessage('Mật khẩu cần có ít nhất 8 ký tự.');
        return;
    }

    if (password !== confirmation) {
        showMessage('Mật khẩu nhập lại chưa khớp.');
        return;
    }

    const submitButton = registerForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;

    try {

        const credential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        await updateProfile(credential.user, {
            displayName: name
        });

        showMessage('Tạo tài khoản thành công! Đang chuyển trang...');

        window.location.href = '../index.html';

    } catch (error) {

        console.error(error);

        showMessage(getErrorMessage(error.code));

    } finally {

        submitButton.disabled = false;
    }
});


// ===================================
// 8. FIREBASE LOGIN
// ===================================

loginForm.addEventListener('submit', async (event) => {

    event.preventDefault();
    clearMessage();

    if (!loginForm.reportValidity()) return;

    const email = document
        .getElementById('loginEmail')
        .value.trim();

    const password = document
        .getElementById('loginPassword')
        .value;

    const submitButton = loginForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;

    try {

        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        showMessage('Đăng nhập thành công! Đang chuyển trang...');

        window.location.href = '../index.html';

    } catch (error) {

        console.error(error);

        showMessage(getErrorMessage(error.code));

    } finally {

        submitButton.disabled = false;
    }
});


// ===================================
// 9. FORGOT PASSWORD
// ===================================

document.getElementById('forgotPassword').addEventListener(
    'click',
    async () => {

        clearMessage();

        const email = document
            .getElementById('loginEmail')
            .value.trim();

        if (!email) {
            showMessage('Vui lòng nhập email trước.');
            return;
        }

        try {

            await sendPasswordResetEmail(auth, email);

            showMessage(
                'Nếu email hợp lệ, hướng dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư của bạn.'
            );

        } catch (error) {

            console.error(error);

            showMessage(getErrorMessage(error.code));
        }
    }
);


// ===================================
// 10. AUTH STATE
// ===================================

onAuthStateChanged(auth, (user) => {

    if (user) {
        console.log('Metube user:', user.displayName);
        console.log('Email:', user.email);
        console.log('UID:', user.uid);
    } else {
        console.log('Chưa đăng nhập.');
    }
});


// ===================================
// 11. FIREBASE ERROR MESSAGES
// ===================================

function getErrorMessage(code) {

    const messages = {

        'auth/email-already-in-use':
            'Email này đã được đăng ký.',

        'auth/invalid-email':
            'Địa chỉ email không hợp lệ.',

        'auth/weak-password':
            'Mật khẩu chưa đủ mạnh.',

        'auth/invalid-credential':
            'Email hoặc mật khẩu không chính xác.',

        'auth/user-disabled':
            'Tài khoản đã bị vô hiệu hóa.',

        'auth/too-many-requests':
            'Bạn đã thử quá nhiều lần. Hãy thử lại sau.',

        'auth/network-request-failed':
            'Không thể kết nối mạng.',

        'auth/operation-not-allowed':
            'Firebase chưa bật phương thức Email/Password.'
    };

    return messages[code] || 'Đã xảy ra lỗi: ' + code;
}


// ===================================
// 12. FOOTER YEAR
// ===================================

document.getElementById('currentYear').textContent =
    new Date().getFullYear();
