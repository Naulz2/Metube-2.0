import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  deleteDoc,
  writeBatch,
  Timestamp,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Copy the EXACT Web App config from your working Auth.js.
// Never paste a Firebase Admin SDK key or Service Account JSON here.
const firebaseConfig = {
  apiKey: 'AIzaSyAwZwV2ZVf3hekYUmvkTp40htSQuYqkv6U',
  authDomain: 'metube-2-0.firebaseapp.com',
  projectId: 'metube-2-0',
  storageBucket: 'metube-2-0.firebasestorage.app',
  messagingSenderId: '483085297979',
  appId: '1:483085297979:web:c136c2b3e7b096c1aeaf1e'
};

const firebaseConfigReady = ["apiKey", "authDomain", "projectId", "appId"].every((key) => {
  const value = firebaseConfig[key];
  return typeof value === "string" && value.trim() && !value.startsWith("YOUR_");
});

let firebaseAuth = null;
let firestoreDb = null;
if (firebaseConfigReady) {
  const firebaseApp = initializeApp(firebaseConfig);
  firebaseAuth = getAuth(firebaseApp);
  firestoreDb = getFirestore(firebaseApp);
}

(() => {
  "use strict";

  const LEGACY_STORAGE_KEY = "metube.musicLibrary.v2";
  const GUEST_STORAGE_KEY = "metube.musicLibrary.guest.v3";
  const USER_STORAGE_PREFIX = "metube.musicLibrary.user.v3.";
  const THEME_KEY = "metube.theme";
  const MAX_VIDEOS = 200;

  // Giữ lại 20 video mẫu từ file music.html ban đầu.
  const defaultVideos = [
    { name: "Nguyễn Luân", videoId: "E5hVng18OvA" },
    { name: "Lê Văn Tài", videoId: "VpspAxQF2X4" },
    { name: "Ng Luân", videoId: "Gv8d1vJGk30" },
    { name: "Lê Tài", videoId: "CFhEEPG-FiM" },
    { name: "Ng Luân", videoId: "dCwHNyPwC64" },
    { name: "Nguyễn Luân", videoId: "r5JEgaDK7H0" },
    { name: "Lộc Nguyễn", videoId: "gdVqffroMIQ" },
    { name: "Ng Luân", videoId: "FSvd3j1Y8vQ" },
    { name: "Lê Tài", videoId: "EV-91JV4Fws" },
    { name: "Ng Luân", videoId: "y576-ONm5II" },
    { name: "Trinh Võ", videoId: "740fTMOBZdY" },
    { name: "Minh Thư", videoId: "w-Ele0UMXr0" },
    { name: "Nhựt Trường", videoId: "GOSiWQlZdVU" },
    { name: "Vũ Luân", videoId: "nLS7bOUrt2o" },
    { name: "Luân", videoId: "dnCVzm9s6oE" },
    { name: "Luân", videoId: "1enP3cPBXqQ" },
    { name: "Luân", videoId: "cthtCRmTcgA" },
    { name: "Luân", videoId: "T7ksmtaVeOk" },
    { name: "Luân", videoId: "itcjJBn5ogE" },
    { name: "Luân", videoId: "qIM56IoaL34" }
  ];

  const $ = (selector) => document.querySelector(selector);
  const elements = {
    grid: $("#videoGrid"), empty: $("#emptyState"), emptyTitle: $("#emptyTitle"), emptyMessage: $("#emptyMessage"),
    search: $("#searchInput"), clearSearch: $("#clearSearch"), sort: $("#sortSelect"),
    title: $("#libraryTitle"), resultLabel: $("#resultLabel"),
    allCount: $("#allCount"), favoriteCount: $("#favoriteCount"), totalStat: $("#totalStat"),
    favoriteStat: $("#favoriteStat"), visibleStat: $("#visibleStat"),
    modal: $("#videoModal"), modalTitle: $("#modalTitle"), form: $("#videoForm"),
    personName: $("#personName"), youtubeUrl: $("#youtubeUrl"), formError: $("#formError"),
    saveButton: $("#saveVideoButton"), themeButton: $("#themeButton"), toast: $("#toast"),
    importFile: $("#importFile"),
    cloudStatus: $("#cloudStatusText"),
    footerSyncText: $("#footerSyncText"),
    musicAccount: $("#musicAccount"),
    musicAvatar: $("#musicAvatar"),
    musicUserName: $("#musicUserName"),
    musicUserEmail: $("#musicUserEmail"),
    musicLoginLink: $("#musicLoginLink"),
    musicProfileLink: $("#musicProfileLink"),
    musicLogoutButton: $("#musicLogoutButton")
  };

  let currentUser = null;
  let storageKey = GUEST_STORAGE_KEY;
  let videos = [];
  let currentView = "all";
  let editingId = null;
  let toastTimer = null;
  let lastFocusedElement = null;

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return `video-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function normalizeVideo(item) {
    if (!item || typeof item !== "object") return null;
    const name = typeof item.name === "string" ? item.name.trim().slice(0, 80) : "";
    const videoId = typeof item.videoId === "string" ? item.videoId.trim() : "";
    if (!name || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
    return {
      id: typeof item.id === "string" && item.id ? item.id : makeId(),
      name,
      videoId,
      favorite: item.favorite === true,
      createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now()
    };
  }

  function parseStoredVideos(raw) {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(normalizeVideo).filter(Boolean) : null;
    } catch (error) {
      console.warn("Không thể đọc dữ liệu Music Library:", error);
      return null;
    }
  }

  function loadVideos(key, allowLegacyFallback = false) {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) return parseStoredVideos(saved) || [];
      if (allowLegacyFallback) {
        const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy !== null) return parseStoredVideos(legacy) || [];
      }
    } catch (error) {
      console.warn("Không thể đọc dữ liệu Music Library:", error);
    }
    return defaultVideos.map((item) => normalizeVideo({ ...item, id: makeId(), favorite: false, createdAt: Date.now() }));
  }

  function readLegacyLibrary() {
    try {
      const guestCopy = parseStoredVideos(localStorage.getItem(GUEST_STORAGE_KEY));
      if (guestCopy && guestCopy.length) return guestCopy;
      const legacyCopy = parseStoredVideos(localStorage.getItem(LEGACY_STORAGE_KEY));
      if (legacyCopy && legacyCopy.length) return legacyCopy;
    } catch (error) {
      console.warn("Không thể đọc thư viện cũ:", error);
    }
    return null;
  }

  function saveLocalVideos() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(videos));
      return true;
    } catch (error) {
      console.error("Không thể lưu Music Library trên thiết bị:", error);
      showToast("Trình duyệt không thể lưu dữ liệu cục bộ. Hãy kiểm tra dung lượng lưu trữ.");
      return false;
    }
  }

  function setCloudStatus(message, state = "offline") {
    if (elements.cloudStatus) elements.cloudStatus.textContent = message;
    if (elements.footerSyncText) elements.footerSyncText.textContent = message;
    const card = document.querySelector(".storage-card");
    if (card) {
      let dot = card.querySelector(".cloud-status-dot");
      if (!dot) {
        dot = document.createElement("span");
        dot.className = "cloud-status-dot";
        const icon = card.querySelector(".storage-icon");
        if (icon) icon.insertAdjacentElement("afterend", dot);
      }
      dot.className = `cloud-status-dot ${state}`;
    }
  }

  function updateAccountUI(user) {
    const signedIn = Boolean(user);
    elements.musicAccount.hidden = !signedIn;
    elements.musicLoginLink.hidden = signedIn;
    elements.musicProfileLink.hidden = !signedIn;
    elements.musicLogoutButton.hidden = !signedIn;
    if (user) {
      const displayName = user.displayName || user.email?.split("@")[0] || "Thành viên";
      elements.musicAvatar.textContent = displayName.trim().charAt(0).toUpperCase() || "M";
      elements.musicUserName.textContent = displayName;
      elements.musicUserEmail.textContent = user.email || "";
    }
  }


  async function writeLibraryToCloud() {
    if (!currentUser || !firestoreDb) return false;

    if (videos.length > MAX_VIDEOS) {
      throw new Error(
        `Thư viện hiện giới hạn ${MAX_VIDEOS} video để đồng bộ an toàn.`
      );
    }

    const batch = writeBatch(firestoreDb);

    // Chỉ thêm hoặc cập nhật video.
    // Không tự động xóa tài liệu đang tồn tại trên Cloud.
    videos.forEach((video) => {
      const videoRef = doc(
        firestoreDb,
        "users",
        currentUser.uid,
        "musicLibrary",
        video.id
      );

      const createdAt = Timestamp.fromMillis(
        Number(video.createdAt) || Date.now()
      );

      batch.set(videoRef, {
        id: video.id,
        name: video.name,
        videoId: video.videoId,
        favorite: video.favorite === true,
        createdAt,
        updatedAt: serverTimestamp()
      });
    });

    await batch.commit();
    return true;
  }


  async function saveVideos() {
    const localSaved = saveLocalVideos();

    if (!localSaved) {
      throw new Error("Không thể lưu dữ liệu trên thiết bị.");
    }

    if (!currentUser || !firestoreDb) return false;
    
    try {
      await writeLibraryToCloud();
      setCloudStatus("Đã đồng bộ lên tài khoản", "online");
      return true;
    } catch (error) {
      console.error("Đồng bộ Music Library thất bại:", error);
      setCloudStatus("Chưa đồng bộ – kiểm tra Firestore Rules/mạng", "error");
      throw error;
    }
  }

  async function loadUserLibrary(user) {
    const userStorageKey = `${USER_STORAGE_PREFIX}${user.uid}`;
    const libraryRef = collection(firestoreDb, "users", user.uid, "musicLibrary");
    setCloudStatus("Đang tải thư viện từ Cloud Firestore…", "offline");

    const snapshot = await getDocs(libraryRef);
    if (snapshot.empty) {
      const cachedForThisUser = parseStoredVideos(localStorage.getItem(userStorageKey));
      const oldLocalLibrary = cachedForThisUser?.length ? cachedForThisUser : readLegacyLibrary();

      if (oldLocalLibrary?.length) {
        const shouldMigrate = window.confirm(
          `Tìm thấy ${oldLocalLibrary.length} video đã lưu trên trình duyệt này. Bạn có muốn chuyển chúng vào thư viện riêng của tài khoản đang đăng nhập không?\n\nChọn Hủy để bắt đầu bằng 20 video mẫu.`
        );
        videos = shouldMigrate
          ? oldLocalLibrary
          : defaultVideos.map((item) => normalizeVideo({ ...item, id: makeId(), favorite: false, createdAt: Date.now() }));
      } else {
        videos = defaultVideos.map((item) => normalizeVideo({ ...item, id: makeId(), favorite: false, createdAt: Date.now() }));
      }

      storageKey = userStorageKey;
      await writeLibraryToCloud();
      saveLocalVideos();
      showToast(`Đã khởi tạo thư viện Cloud với ${videos.length} video.`);
    } else {
      videos = snapshot.docs.map((item) => {
        const data = item.data();
        return normalizeVideo({
          ...data,
          id: item.id,
          createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : Number(data.createdAt)
        });
      }).filter(Boolean);
      storageKey = userStorageKey;
      saveLocalVideos();
    }

    setCloudStatus("Đã đồng bộ tài khoản – dùng được trên nhiều thiết bị", "online");
    render();
  }

  function handleAuthState(user) {
    currentUser = user || null;
    updateAccountUI(currentUser);

    if (!currentUser) {
      storageKey = GUEST_STORAGE_KEY;
      videos = loadVideos(storageKey, true);
      setCloudStatus("Khách: dữ liệu chỉ lưu trên thiết bị này", "offline");
      render();
      return;
    }

    loadUserLibrary(currentUser).catch((error) => {
      console.error("Không thể tải thư viện Cloud:", error);
      storageKey = `${USER_STORAGE_PREFIX}${currentUser.uid}`;
      videos = loadVideos(storageKey, false);
      setCloudStatus("Không tải được Cloud – kiểm tra Rules và kết nối", "error");
      showToast(error.code === "permission-denied"
        ? "Firestore từ chối truy cập. Hãy cập nhật Rules theo file firestore.rules."
        : "Không thể tải thư viện Cloud. Kiểm tra mạng và thử tải lại.");
      render();
    });
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 2600);
  }

  function extractYouTubeId(value) {
    const input = String(value || "").trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(input)) return input;

    let url;
    try {
      url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    } catch {
      return null;
    }

    const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
    if (!["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) return null;

    let id = "";
    if (host === "youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (url.pathname === "/watch") {
      id = url.searchParams.get("v") || "";
    } else {
      const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})(?:\/|$)/);
      id = match ? match[1] : "";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }

  function getVisibleVideos() {
    const query = elements.search.value.trim().toLocaleLowerCase("vi");
    let result = videos.filter((video) => {
      const matchesView = currentView === "all" || video.favorite;
      const matchesQuery = !query || video.name.toLocaleLowerCase("vi").includes(query) || video.videoId.toLowerCase().includes(query);
      return matchesView && matchesQuery;
    });

    switch (elements.sort.value) {
      case "oldest": result.sort((a, b) => a.createdAt - b.createdAt); break;
      case "name": result.sort((a, b) => a.name.localeCompare(b.name, "vi")); break;
      default: result.sort((a, b) => b.createdAt - a.createdAt);
    }
    return result;
  }

  function createCard(video) {
    const card = document.createElement("article");
    card.className = "video-card";
    card.dataset.id = video.id;

    const frame = document.createElement("div");
    frame.className = "video-frame";

    const playButton = document.createElement("button");
    playButton.className = "video-thumb";
    playButton.type = "button";
    playButton.setAttribute("aria-label", `Phát video của ${video.name}`);

    const image = document.createElement("img");
    image.src = `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;
    image.alt = `Ảnh xem trước video của ${video.name}`;
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => {
      if (!image.dataset.fallback) {
        image.dataset.fallback = "true";
        image.src = `https://i.ytimg.com/vi/${video.videoId}/default.jpg`;
      }
    }, { once: true });

    const playOverlay = document.createElement("span");
    playOverlay.className = "play-overlay";
    playOverlay.setAttribute("aria-hidden", "true");
    playOverlay.textContent = "▶";
    playButton.append(image, playOverlay);
    playButton.addEventListener("click", () => loadPlayer(frame, video));
    frame.appendChild(playButton);

    const content = document.createElement("div");
    content.className = "card-content";

    const titleRow = document.createElement("div");
    titleRow.className = "card-title-row";
    const titleGroup = document.createElement("div");
    titleGroup.style.minWidth = "0";
    const name = document.createElement("h3");
    name.className = "card-name";
    name.textContent = video.name;
    const id = document.createElement("p");
    id.className = "card-id";
    id.textContent = `YouTube ID: ${video.videoId}`;
    titleGroup.append(name, id);

    const favoriteButton = document.createElement("button");
    favoriteButton.type = "button";
    favoriteButton.className = `favorite-button${video.favorite ? " active" : ""}`;
    favoriteButton.textContent = "♥";
    favoriteButton.title = video.favorite ? "Bỏ yêu thích" : "Thêm vào yêu thích";
    favoriteButton.setAttribute("aria-label", favoriteButton.title);
    favoriteButton.setAttribute("aria-pressed", String(video.favorite));
    favoriteButton.addEventListener("click", () => toggleFavorite(video.id));
    titleRow.append(titleGroup, favoriteButton);

    const actions = document.createElement("div");
    actions.className = "card-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "card-action";
    editButton.textContent = "✎ Sửa";
    editButton.addEventListener("click", () => openEditModal(video.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "card-action delete";
    deleteButton.textContent = "× Xóa";
    deleteButton.addEventListener("click", () => deleteVideo(video.id));
    actions.append(editButton, deleteButton);

    content.append(titleRow, actions);
    card.append(frame, content);
    return card;
  }


  function loadPlayer(frame, video) {
    const iframe = document.createElement("iframe");

    iframe.src = `https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`;
    iframe.title = `Video YouTube của ${video.name}`;
    iframe.loading = "lazy";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "frame-close";
    closeButton.textContent = "× Đóng video";
    closeButton.setAttribute("aria-label", "Đóng video");

    closeButton.addEventListener("click", () => {
      const card = frame.closest(".video-card");
      if (card) {
        card.replaceWith(createCard(video));
      }
    });

    // Chỉ đặt iframe trong khung video.
    frame.replaceChildren(iframe);

    // Đưa nút đóng xuống dưới video.
    const card = frame.closest(".video-card");
    const content = card?.querySelector(".card-content");

    if (content) {
      content.prepend(closeButton);
    }
  }


  function render() {
    const visible = getVisibleVideos();
    const favoriteTotal = videos.filter((video) => video.favorite).length;
    elements.grid.replaceChildren(...visible.map(createCard));

    elements.allCount.textContent = videos.length;
    elements.favoriteCount.textContent = favoriteTotal;
    elements.totalStat.textContent = videos.length;
    elements.favoriteStat.textContent = favoriteTotal;
    elements.visibleStat.textContent = visible.length;
    elements.resultLabel.textContent = `${visible.length} / ${videos.length} video`;
    elements.title.textContent = currentView === "favorites" ? "Video yêu thích" : "Tất cả video";
    elements.clearSearch.hidden = !elements.search.value;

    const noVideosAtAll = videos.length === 0;
    elements.empty.hidden = visible.length !== 0;
    if (noVideosAtAll) {
      elements.emptyTitle.textContent = "Thư viện đang trống";
      elements.emptyMessage.textContent = "Thêm video YouTube đầu tiên để bắt đầu xây dựng thư viện của bạn.";
    } else if (currentView === "favorites" && !elements.search.value) {
      elements.emptyTitle.textContent = "Chưa có video yêu thích";
      elements.emptyMessage.textContent = "Nhấn biểu tượng trái tim trên một video để lưu vào danh sách yêu thích.";
    } else {
      elements.emptyTitle.textContent = "Không tìm thấy video";
      elements.emptyMessage.textContent = "Thử từ khóa khác hoặc xóa nội dung tìm kiếm.";
    }
    $("#emptyAddButton").hidden = !noVideosAtAll;
  }

  function openAddModal() {
    editingId = null;
    lastFocusedElement = document.activeElement;
    elements.modalTitle.textContent = "Thêm video mới";
    elements.saveButton.textContent = "Lưu video";
    elements.form.reset();
    hideFormError();
    elements.modal.hidden = false;
    document.body.style.overflow = "hidden";
    elements.personName.focus();
  }

  function openEditModal(id) {
    const video = videos.find((item) => item.id === id);
    if (!video) return;
    editingId = id;
    lastFocusedElement = document.activeElement;
    elements.modalTitle.textContent = "Chỉnh sửa video";
    elements.saveButton.textContent = "Lưu thay đổi";
    elements.personName.value = video.name;
    elements.youtubeUrl.value = video.videoId;
    hideFormError();
    elements.modal.hidden = false;
    document.body.style.overflow = "hidden";
    elements.personName.focus();
  }

  function closeModal() {
    elements.modal.hidden = true;
    document.body.style.overflow = "";
    hideFormError();
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
  }

  function showFormError(message) {
    elements.formError.textContent = message;
    elements.formError.hidden = false;
  }

  function hideFormError() {
    elements.formError.textContent = "";
    elements.formError.hidden = true;
  }

  async function saveVideo(event) {
    event.preventDefault();
    const name = elements.personName.value.trim();
    const rawUrl = elements.youtubeUrl.value.trim();
    const videoId = extractYouTubeId(rawUrl);

    if (!name) return showFormError("Bạn hãy nhập tên người hoặc tên video.");
    if (!videoId) return showFormError("Link chưa hợp lệ. Hãy nhập link YouTube hoặc Video ID gồm đúng 11 ký tự.");

    if (editingId) {
      const video = videos.find((item) => item.id === editingId);
      if (!video) return closeModal();
      video.name = name;
      video.videoId = videoId;
      // Thông báo sẽ hiển thị sau khi lưu cục bộ/Cloud hoàn tất.
    } else {
      videos.unshift({ id: makeId(), name, videoId, favorite: false, createdAt: Date.now() });
      // Thông báo sẽ hiển thị sau khi lưu cục bộ/Cloud hoàn tất.
    }

    const wasEditing = Boolean(editingId);
    closeModal();
    if (currentView === "favorites" && !wasEditing) currentView = "all";
    render();
    try {
      const synced = await saveVideos();
      showToast(wasEditing
        ? (synced ? "Đã cập nhật và đồng bộ video." : "Đã cập nhật video trên thiết bị.")
        : (synced ? "Đã thêm video và đồng bộ lên Cloud." : "Đã thêm video trên thiết bị."));
    } catch (error) {
      showToast("Đã lưu trên thiết bị, nhưng Cloud chưa cập nhật. Hãy kiểm tra Rules.");
    }
  }

  async function toggleFavorite(id) {
    const video = videos.find((item) => item.id === id);
    if (!video) return;
    video.favorite = !video.favorite;
    render();
    try {
      const synced = await saveVideos();
      showToast(video.favorite
        ? (synced ? "Đã thêm vào yêu thích và đồng bộ Cloud." : "Đã thêm vào yêu thích trên thiết bị.")
        : (synced ? "Đã bỏ yêu thích và đồng bộ Cloud." : "Đã bỏ yêu thích trên thiết bị."));
    } catch (error) {
      showToast("Đã thay đổi trên thiết bị, nhưng Cloud chưa cập nhật. Hãy kiểm tra Rules.");
    }
  }


  async function deleteVideo(id) {
    const video = videos.find((item) => item.id === id);
    if (!video) return;

    if (!window.confirm(
      `Bạn có chắc muốn xóa video của “${video.name}” khỏi thư viện?`
    )) return;

    const previousVideos = videos.map((item) => ({ ...item }));

    videos = videos.filter((item) => item.id !== id);
    render();

    try {
      const localSaved = saveLocalVideos();

      if (!localSaved) {
        throw new Error("Không thể lưu thay đổi trên thiết bị.");
      }

      if (currentUser && firestoreDb) {
        const videoRef = doc(
          firestoreDb,
          "users",
          currentUser.uid,
          "musicLibrary",
          id
        );

        await deleteDoc(videoRef);

        setCloudStatus("Đã đồng bộ lên tài khoản", "online");
        showToast("Đã xóa video trên thiết bị và Cloud.");
      } else {
        showToast("Đã xóa video trên thiết bị.");
      }
    } catch (error) {
      console.error("Xóa video thất bại:", error);

      // Khôi phục danh sách nếu thao tác thất bại.
      videos = previousVideos;
      saveLocalVideos();
      render();

      setCloudStatus(
        "Xóa thất bại – dữ liệu đã được khôi phục cục bộ",
        "error"
      );

      showToast(
        "Không thể hoàn tất thao tác xóa. Đã khôi phục danh sách trên thiết bị."
      );
    }
  }


  function setView(view) {
    currentView = view;
    document.querySelectorAll(".nav-item").forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    render();
  }

  function exportData() {
    const payload = {
      app: "Metube Music Library",
      version: 2,
      exportedAt: new Date().toISOString(),
      videos
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `metube-music-library-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast("Đã xuất bản sao dữ liệu JSON.");
  }


  async function importData(file) {
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const source = Array.isArray(parsed) ? parsed : parsed.videos;

      if (!Array.isArray(source)) {
        throw new Error("File không chứa danh sách video hợp lệ.");
      }

      // Chuẩn hóa và thống kê dữ liệu
      const imported = source.map(normalizeVideo).filter(Boolean);
      const invalidCount = source.length - imported.length;

      if (source.length > 0 && imported.length === 0) {
        throw new Error("Không tìm thấy video hợp lệ trong file.");
      }

      // Tạo bản sao thư viện hiện tại để tránh thay đổi dữ liệu
      // nếu quá trình kiểm tra gặp lỗi.
      const merged = videos.map(video => ({ ...video }));

      // Tra cứu video hiện có bằng YouTube Video ID
      const videoIndex = new Map(
        merged.map((video, index) => [video.videoId, index])
      );

      let addedCount = 0;
      let duplicateCount = 0;

      for (const video of imported) {
        const existingIndex = videoIndex.get(video.videoId);

        if (existingIndex !== undefined) {
          // Video đã tồn tại: không thêm bản sao.
          duplicateCount++;

          // Không làm mất trạng thái yêu thích đã có.
          if (video.favorite) {
            merged[existingIndex].favorite = true;
          }

          continue;
        }

        // Tránh trùng ID tài liệu Firestore.
        const usedIds = new Set(merged.map(item => item.id));

        if (usedIds.has(video.id)) {
          video.id = makeId();
        }

        videoIndex.set(video.videoId, merged.length);
        merged.push(video);
        addedCount++;
      }

      // Kiểm tra giới hạn trước khi ghi dữ liệu
      if (merged.length > MAX_VIDEOS) {
        throw new Error(
          `Sau khi gộp sẽ có ${merged.length} video, vượt giới hạn ${MAX_VIDEOS} video. Không có dữ liệu nào bị thay đổi.`
        );
      }

      const message =
        `Tìm thấy ${source.length} mục trong file.\n\n` +
        `Video mới: ${addedCount}\n` +
        `Video trùng: ${duplicateCount}\n` +
        `Video không hợp lệ: ${invalidCount}\n\n` +
        `Thư viện hiện tại: ${videos.length} video\n` +
        `Sau khi gộp: ${merged.length} video\n\n` +
        `Bạn có muốn tiếp tục gộp dữ liệu không?`;

      if (!window.confirm(message)) return;

      // Chỉ cập nhật thư viện sau khi đã kiểm tra hoàn tất.
      videos = merged;

      setView("all");
      elements.search.value = "";
      render();

      const synced = await saveVideos();

      const resultMessage =
        `Đã gộp thành công!\n` +
        `Thêm mới: ${addedCount}\n` +
        `Video trùng: ${duplicateCount}\n` +
        `Không hợp lệ: ${invalidCount}\n` +
        `Tổng thư viện: ${videos.length} video`;

      showToast(
        synced
          ? `Đã gộp ${addedCount} video mới và đồng bộ Cloud.`
          : `Đã gộp ${addedCount} video trên thiết bị.`
      );

      console.info("Kết quả nhập Music Library:", resultMessage);

    } catch (error) {
      console.error("Lỗi nhập Music Library:", error);
      showToast(error.message || "Không thể đọc file dữ liệu.");
    } finally {
      elements.importFile.value = "";
    }
  }


  function applyTheme(theme) {
    const isLight = theme === "light";
    document.body.classList.toggle("light", isLight);
    elements.themeButton.textContent = isLight ? "☾" : "☼";
    elements.themeButton.title = isLight ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng";
    elements.themeButton.setAttribute("aria-label", elements.themeButton.title);
    document.querySelector('meta[name="theme-color"]').content = isLight ? "#f2f5fb" : "#0b1020";
    try { localStorage.setItem(THEME_KEY, theme); } catch (error) { /* Theme vẫn hoạt động trong phiên hiện tại. */ }
  }

  function init() {
    let savedTheme = "dark";
    try { savedTheme = localStorage.getItem(THEME_KEY) || "dark"; } catch (error) { /* Bỏ qua nếu storage bị chặn. */ }
    applyTheme(savedTheme);
    $("#yearNow").textContent = new Date().getFullYear();

    document.querySelectorAll(".nav-item").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
    $("#openAddButton").addEventListener("click", openAddModal);
    $("#emptyAddButton").addEventListener("click", openAddModal);
    elements.form.addEventListener("submit", saveVideo);
    document.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeModal));
    elements.modal.addEventListener("click", (event) => { if (event.target === elements.modal) closeModal(); });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !elements.modal.hidden) closeModal(); });
    elements.search.addEventListener("input", render);
    elements.clearSearch.addEventListener("click", () => { elements.search.value = ""; render(); elements.search.focus(); });
    elements.sort.addEventListener("change", render);
    elements.themeButton.addEventListener("click", () => applyTheme(document.body.classList.contains("light") ? "dark" : "light"));
    $("#exportButton").addEventListener("click", exportData);
    $("#importButton").addEventListener("click", () => elements.importFile.click());
    elements.importFile.addEventListener("change", (event) => importData(event.target.files[0]));
    $("#menuButton").addEventListener("click", () => document.body.classList.toggle("menu-open"));
    document.addEventListener("click", (event) => {
      if (document.body.classList.contains("menu-open") && !event.target.closest(".sidebar") && !event.target.closest("#menuButton")) {
        document.body.classList.remove("menu-open");
      }
    });

    elements.musicLogoutButton.addEventListener("click", async () => {
      if (!firebaseAuth || !currentUser) return;
      elements.musicLogoutButton.disabled = true;
      try {
        await signOut(firebaseAuth);
        showToast("Đã đăng xuất khỏi Metube.");
      } catch (error) {
        console.error("Đăng xuất thất bại:", error);
        showToast("Không thể đăng xuất. Hãy thử lại.");
      } finally {
        elements.musicLogoutButton.disabled = false;
      }
    });

    if (firebaseAuth) {
      // Chờ Firebase xác định tài khoản rồi mới hiển thị thư viện.
      onAuthStateChanged(firebaseAuth, handleAuthState);
    } else {
      // Nếu chưa có Firebase thì sử dụng thư viện khách.
      updateAccountUI(null);

      storageKey = GUEST_STORAGE_KEY;
      videos = loadVideos(storageKey, true);

      setCloudStatus(
        "Chưa cấu hình Firebase – dữ liệu chỉ lưu trên thiết bị",
        "error"
      );

      render();
      showToast("Firebase chưa được cấu hình. Đang sử dụng thư viện Local.");
    }
  }

  init();
})();