// ========================
// METUBE 2.0
// ========================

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