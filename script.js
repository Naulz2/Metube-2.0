// ========================
// METUBE 2.0
// ========================

import { initializeApp } from
"https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getAuth,
    onAuthStateChanged,
    signOut
} from
"https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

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

// CLOCK

function updateClock() {
    const now = new Date();

    const clock = document.getElementById("clock");
    const date = document.getElementById("date");

    if (clock) {
        clock.textContent = now.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
    }

    if (date) {
        date.textContent = now.toLocaleDateString("vi-VN", {
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }
}

updateClock();
setInterval(updateClock, 1000);

// THEME

const themeButton = document.getElementById("themeButton");

if (themeButton) {
    themeButton.addEventListener("click", () => {
        document.body.classList.toggle("light");

        const isLight = document.body.classList.contains("light");

        themeButton.textContent = isLight ? "☾" : "☀";

        localStorage.setItem("metube-theme", isLight ? "light" : "dark");
    });
}

const savedTheme = localStorage.getItem("metube-theme");

if (savedTheme === "light") {
    document.body.classList.add("light");
    if (themeButton) themeButton.textContent = "☾";
}

// SEARCH

const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

function searchWeb() {
    const query = searchInput.value.trim();

    if (!query) {
        searchInput.focus();
        return;
    }

    window.open(
        "https://www.google.com/search?q=" + encodeURIComponent(query),
        "_blank"
    );
}

if (searchButton) {
    searchButton.addEventListener("click", searchWeb);
}

if (searchInput) {
    searchInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            searchWeb();
        }
    });
}

// MINI GAME

const gameButton = document.getElementById("gameButton");
const gameResult = document.getElementById("gameResult");

if (gameButton && gameResult) {
    gameButton.addEventListener("click", () => {
        const random = Math.floor(Math.random() * 1000);

        gameResult.textContent =
            "Your random score: " + random;

        gameButton.textContent = "Thử lại";
    });
}
// ==============================
// FIREBASE USER AUTHENTICATION
// ==============================

const loginLink = document.getElementById("loginLink");
const userMenu = document.getElementById("userMenu");

const userAvatar = document.getElementById("userAvatar");
const accountName = document.getElementById("accountName");
const accountEmail = document.getElementById("accountEmail");

const logoutButton = document.getElementById("logoutButton");

// Theo dõi trạng thái tài khoản
onAuthStateChanged(auth, (user) => {

    if (user) {

        const name = user.displayName ||
            user.email?.split("@")[0] ||
            "Thành viên";

        accountName.textContent = name;
        accountEmail.textContent = user.email || "";

        userAvatar.textContent =
            name.charAt(0).toUpperCase();

        loginLink.hidden = true;
        userMenu.hidden = false;

        console.log("Metube: Đã đăng nhập", user.uid);

    } else {

        loginLink.hidden = false;
        userMenu.hidden = true;

        console.log("Metube: Chưa đăng nhập");
    }

    // Chỉ hiện giao diện sau khi Firebase đã kiểm tra xong
    document.body.classList.remove("auth-pending");

});

// ĐĂNG XUẤT
logoutButton.addEventListener("click", async () => {

    const confirmed = confirm(
        "Bạn có chắc muốn đăng xuất khỏi Metube?"
    );

    if (!confirmed) return;

    logoutButton.disabled = true;

    try {

        await signOut(auth);

        alert("Bạn đã đăng xuất thành công!");

    } catch (error) {

        console.error("Logout error:", error);

        alert("Đăng xuất thất bại. Vui lòng thử lại.");

    } finally {

        logoutButton.disabled = false;
    }
});
