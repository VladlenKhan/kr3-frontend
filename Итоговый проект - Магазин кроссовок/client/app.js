const FALLBACK_PRODUCTS = [
  {
    id: "nx-001",
    brand: "Nike",
    name: "Air Max Daybreak",
    price: 14990,
    stock: 3,
    badge: "Restock",
    colorway: "Bone / Clay / Graphite",
    description: "Городская пара для ежедневной носки с амортизацией и мягким верхом.",
    releaseDate: "2026-05-02T10:00:00.000Z",
    tone: "sunset"
  },
  {
    id: "ad-002",
    brand: "Adidas",
    name: "Campus Future",
    price: 12990,
    stock: 8,
    badge: "New",
    colorway: "Cream / Forest",
    description: "Минималистичная модель в ретро-стиле для повседневного каталога.",
    releaseDate: "2026-05-09T10:00:00.000Z",
    tone: "forest"
  },
  {
    id: "nb-003",
    brand: "New Balance",
    name: "Velocity 9060",
    price: 17990,
    stock: 1,
    badge: "Low Stock",
    colorway: "Silver / Mist",
    description: "Акцентная пара с объемной подошвой и мягкой посадкой.",
    releaseDate: "2026-05-16T10:00:00.000Z",
    tone: "steel"
  },
  {
    id: "as-004",
    brand: "ASICS",
    name: "Gel Pulse Runner",
    price: 13990,
    stock: 5,
    badge: "Popular",
    colorway: "Pearl / Navy",
    description: "Спортивная модель для длинных прогулок и легких тренировок.",
    releaseDate: "2026-06-01T10:00:00.000Z",
    tone: "ocean"
  },
  {
    id: "pm-005",
    brand: "Puma",
    name: "Street Ignite",
    price: 11990,
    stock: 0,
    badge: "Drop Soon",
    colorway: "Black / Ember",
    description: "Легкая повседневная пара, которая готовится к следующему дропу.",
    releaseDate: "2026-05-24T18:00:00.000Z",
    tone: "ember"
  },
  {
    id: "rb-006",
    brand: "Reebok",
    name: "Vector Classic Plus",
    price: 10990,
    stock: 4,
    badge: "Classic",
    colorway: "White / Coal",
    description: "Классический силуэт для базовых образов и офлайн-витрины.",
    releaseDate: "2026-06-12T10:00:00.000Z",
    tone: "linen"
  }
];

const state = {
  products: [],
  filters: {
    query: "",
    brand: "all",
    stock: "all"
  },
  cart: loadJson("sneaker-store-cart", []),
  reminders: loadJson("sneaker-store-reminders", []),
  registration: null,
  vapidPublicKey: "",
  socket: null
};

const elements = {
  productGrid: document.getElementById("product-grid"),
  searchInput: document.getElementById("search-input"),
  brandFilter: document.getElementById("brand-filter"),
  stockFilter: document.getElementById("stock-filter"),
  cartToggle: document.getElementById("cart-toggle"),
  cartList: document.getElementById("cart-list"),
  cartCount: document.getElementById("cart-count"),
  cartTotal: document.getElementById("cart-total"),
  pushToggle: document.getElementById("push-toggle"),
  demoRestock: document.getElementById("demo-restock"),
  liveFeed: document.getElementById("live-feed"),
  reminderForm: document.getElementById("reminder-form"),
  reminderProduct: document.getElementById("reminder-product"),
  reminderTime: document.getElementById("reminder-time"),
  reminderList: document.getElementById("reminder-list"),
  toastStack: document.getElementById("toast-stack"),
  networkBanner: document.getElementById("network-banner"),
  statTotal: document.getElementById("stat-total"),
  statStock: document.getElementById("stat-stock"),
  statCart: document.getElementById("stat-cart"),
  statRelease: document.getElementById("stat-release")
};

document.addEventListener("DOMContentLoaded", init);

async function init() {
  bindEvents();
  pruneExpiredReminders();
  setDefaultReminderTime();
  await registerServiceWorker();
  await loadPublicConfig();
  await loadProducts();
  renderAll();
  await updatePushButtonLabel();
  setupSocket();
  applyHashHighlight();
  updateNetworkBanner();
}

function bindEvents() {
  elements.searchInput.addEventListener("input", event => {
    state.filters.query = event.target.value.trim().toLowerCase();
    renderProducts();
  });

  elements.brandFilter.addEventListener("change", event => {
    state.filters.brand = event.target.value;
    renderProducts();
  });

  elements.stockFilter.addEventListener("change", event => {
    state.filters.stock = event.target.value;
    renderProducts();
  });

  elements.productGrid.addEventListener("click", event => {
    const addButton = event.target.closest("[data-add-to-cart]");
    const remindButton = event.target.closest("[data-quick-reminder]");

    if (addButton) {
      addToCart(addButton.dataset.addToCart);
    }

    if (remindButton) {
      elements.reminderProduct.value = remindButton.dataset.quickReminder;
      elements.reminderTime.focus();
      showToast("Модель подставлена в форму напоминания.");
    }
  });

  elements.cartToggle.addEventListener("click", () => {
    document.getElementById("cart-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  elements.pushToggle.addEventListener("click", handlePushToggle);
  elements.demoRestock.addEventListener("click", simulateRestock);
  elements.reminderForm.addEventListener("submit", handleReminderSubmit);

  window.addEventListener("online", updateNetworkBanner);
  window.addEventListener("offline", updateNetworkBanner);
  window.addEventListener("hashchange", applyHashHighlight);
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    showToast("Service Worker не поддерживается в этом браузере.", "warning");
    return;
  }

  try {
    await navigator.serviceWorker.register("/sw.js");
    state.registration = await navigator.serviceWorker.ready;
  } catch (error) {
    console.error(error);
    showToast("Не удалось зарегистрировать Service Worker.", "warning");
  }
}

async function loadPublicConfig() {
  try {
    const response = await fetch("/api/public-config");
    const data = await response.json();
    state.vapidPublicKey = data.vapidPublicKey || "";
  } catch (error) {
    console.error(error);
    showToast("Не удалось загрузить конфигурацию push.", "warning");
  }
}

async function loadProducts() {
  try {
    const response = await fetch("/api/products", { cache: "no-store" });
    const data = await response.json();
    state.products = Array.isArray(data.items) ? data.items : FALLBACK_PRODUCTS;
    saveJson("sneaker-store-products", state.products);
  } catch (error) {
    const cached = loadJson("sneaker-store-products", FALLBACK_PRODUCTS);
    state.products = cached;
    showToast("Сеть недоступна. Показан офлайн-каталог.", "warning");
  }

  renderBrandOptions();
  renderReminderOptions();
}

function setupSocket() {
  if (typeof io !== "function") {
    showToast("Socket.IO-клиент не найден.", "warning");
    return;
  }

  state.socket = io();

  state.socket.on("catalog:bootstrap", payload => {
    if (!state.products.length && payload.items) {
      state.products = payload.items;
      renderAll();
    }
  });

  state.socket.on("stock:update", product => {
    state.products = state.products.map(item => (item.id === product.id ? product : item));
    renderAll();
    showToast(`${product.name} снова в наличии.`, "success");
  });

  state.socket.on("feed:item", entry => {
    prependFeedItem(entry);
  });

  state.socket.on("reminder:fired", reminder => {
    state.reminders = state.reminders.filter(item => item.id !== reminder.id);
    saveJson("sneaker-store-reminders", state.reminders);
    renderReminders();
    showToast(`Сработало напоминание: ${reminder.productName}.`, "success");
  });
}

function renderAll() {
  renderProducts();
  renderCart();
  renderReminders();
  renderStats();
}

function renderProducts() {
  const items = getFilteredProducts();

  if (!items.length) {
    elements.productGrid.innerHTML = '<div class="empty-state">По выбранным фильтрам ничего не найдено.</div>';
    return;
  }

  elements.productGrid.innerHTML = items
    .map(product => {
      const initials = product.name
        .split(" ")
        .slice(0, 2)
        .map(part => part[0])
        .join("")
        .toUpperCase();

      return `
        <article class="product-card" id="product-${product.id}">
          <div class="product-art tone-${product.tone}">
            <span class="product-badge">${product.badge}</span>
            <div class="product-art__label">${initials}</div>
          </div>
          <div class="product-body">
            <div class="product-meta">
              <span>${product.brand}</span>
              <strong>${formatPrice(product.price)}</strong>
            </div>
            <div>
              <h3>${product.name}</h3>
              <p>${product.colorway}</p>
            </div>
            <p class="product-description">${product.description}</p>
            <div class="product-meta">
              <span>Релиз: ${formatShortDate(product.releaseDate)}</span>
              <span class="stock-pill">${getStockLabel(product.stock)}</span>
            </div>
            <div class="product-actions">
              <button class="product-button" type="button" data-add-to-cart="${product.id}">
                В корзину
              </button>
              <button class="product-button--ghost" type="button" data-quick-reminder="${product.id}">
                Напомнить
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderBrandOptions() {
  const brands = Array.from(new Set(state.products.map(product => product.brand))).sort();
  const options = ['<option value="all">Все</option>']
    .concat(brands.map(brand => `<option value="${brand}">${brand}</option>`))
    .join("");
  elements.brandFilter.innerHTML = options;
}

function renderReminderOptions() {
  elements.reminderProduct.innerHTML = state.products
    .map(product => `<option value="${product.id}">${product.brand} — ${product.name}</option>`)
    .join("");
}

function renderCart() {
  if (!state.cart.length) {
    elements.cartList.className = "mini-list empty-state";
    elements.cartList.textContent = "Корзина пока пуста.";
    elements.cartCount.textContent = "0";
    elements.cartTotal.textContent = "0 ₽";
    return;
  }

  const grouped = state.cart.map(item => {
    const product = state.products.find(entry => entry.id === item.productId) || FALLBACK_PRODUCTS.find(entry => entry.id === item.productId);
    return {
      ...item,
      product
    };
  });

  elements.cartList.className = "mini-list";
  elements.cartList.innerHTML = grouped
    .map(item => {
      return `
        <article class="mini-item">
          <strong>${item.product.name}</strong>
          <div class="product-meta">
            <span>${item.quantity} шт.</span>
            <strong>${formatPrice(item.product.price * item.quantity)}</strong>
          </div>
        </article>
      `;
    })
    .join("");

  const totalItems = grouped.reduce((sum, item) => sum + item.quantity, 0);
  const totalCost = grouped.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  elements.cartCount.textContent = String(totalItems);
  elements.cartTotal.textContent = formatPrice(totalCost);
}

function renderReminders() {
  if (!state.reminders.length) {
    elements.reminderList.className = "mini-list empty-state";
    elements.reminderList.textContent = "Пока нет активных напоминаний.";
    return;
  }

  elements.reminderList.className = "mini-list";
  elements.reminderList.innerHTML = state.reminders
    .sort((left, right) => left.scheduledFor - right.scheduledFor)
    .map(reminder => {
      const product = state.products.find(item => item.id === reminder.productId);
      return `
        <article class="mini-item">
          <strong>${product ? product.name : reminder.productId}</strong>
          <time>${formatLongDate(reminder.scheduledFor)}</time>
        </article>
      `;
    })
    .join("");
}

function renderStats() {
  const totalModels = state.products.length;
  const inStock = state.products.filter(product => product.stock > 0).length;
  const cartItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const nextRelease = state.products
    .map(product => new Date(product.releaseDate))
    .sort((left, right) => left - right)[0];

  elements.statTotal.textContent = String(totalModels);
  elements.statStock.textContent = String(inStock);
  elements.statCart.textContent = String(cartItems);
  elements.statRelease.textContent = nextRelease ? formatShortDate(nextRelease.toISOString()) : "—";
}

function getFilteredProducts() {
  return state.products.filter(product => {
    const matchesQuery =
      !state.filters.query ||
      `${product.brand} ${product.name} ${product.colorway}`.toLowerCase().includes(state.filters.query);

    const matchesBrand =
      state.filters.brand === "all" || product.brand === state.filters.brand;

    const matchesStock =
      state.filters.stock === "all" ||
      (state.filters.stock === "in-stock" && product.stock > 0) ||
      (state.filters.stock === "low-stock" && product.stock > 0 && product.stock <= 2) ||
      (state.filters.stock === "drop-soon" && product.stock === 0);

    return matchesQuery && matchesBrand && matchesStock;
  });
}

function addToCart(productId) {
  const product = state.products.find(item => item.id === productId);

  if (!product) {
    return;
  }

  const existing = state.cart.find(item => item.productId === productId);

  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({ productId, quantity: 1 });
  }

  saveJson("sneaker-store-cart", state.cart);
  renderCart();
  renderStats();
  showToast(`${product.name} добавлена в корзину.`, "success");
}

async function handleReminderSubmit(event) {
  event.preventDefault();

  const productId = elements.reminderProduct.value;
  const scheduledFor = new Date(elements.reminderTime.value).getTime();

  if (!Number.isFinite(scheduledFor)) {
    showToast("Выбери корректные дату и время.", "warning");
    return;
  }

  try {
    const response = await fetch("/api/reminders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ productId, scheduledFor })
    });

    if (!response.ok) {
      throw new Error("Failed to save reminder");
    }

    const data = await response.json();
    state.reminders.push({ id: data.reminderId, productId, scheduledFor: data.scheduledFor });
    saveJson("sneaker-store-reminders", state.reminders);
    renderReminders();
    showToast("Напоминание сохранено.", "success");
  } catch (error) {
    console.error(error);
    showToast("Не удалось сохранить напоминание.", "warning");
  }
}

async function handlePushToggle() {
  if (!("Notification" in window)) {
    showToast("Браузер не поддерживает системные уведомления.", "warning");
    return;
  }

  if (!state.registration || !state.vapidPublicKey) {
    showToast("Push пока недоступен: нет Service Worker или VAPID-ключа.", "warning");
    return;
  }

  const subscription = await state.registration.pushManager.getSubscription();

  if (subscription) {
    await unsubscribeFromPush(subscription);
    return;
  }

  await subscribeToPush();
}

async function subscribeToPush() {
  try {
    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      showToast("Разрешение на push не выдано.", "warning");
      return;
    }

    const subscription = await state.registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(state.vapidPublicKey)
    });

    await fetch("/api/subscribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(subscription)
    });

    await updatePushButtonLabel();
    showToast("Push-уведомления включены.", "success");
  } catch (error) {
    console.error(error);
    showToast("Не удалось подписаться на push.", "warning");
  }
}

async function unsubscribeFromPush(subscription) {
  try {
    await fetch("/api/unsubscribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ endpoint: subscription.endpoint })
    });

    await subscription.unsubscribe();
    await updatePushButtonLabel();
    showToast("Push-уведомления отключены.");
  } catch (error) {
    console.error(error);
    showToast("Не удалось отключить push.", "warning");
  }
}

async function updatePushButtonLabel() {
  if (!state.registration || !("PushManager" in window) || !("Notification" in window)) {
    elements.pushToggle.textContent = "Push не поддерживается";
    elements.pushToggle.disabled = true;
    return;
  }

  const subscription = await state.registration.pushManager.getSubscription();
  elements.pushToggle.disabled = false;
  elements.pushToggle.textContent = subscription ? "Отключить push" : "Подписаться на push";
}

async function simulateRestock() {
  const candidates = state.products.filter(product => product.stock <= 2);
  const product = candidates[Math.floor(Math.random() * candidates.length)] || state.products[0];

  if (!product) {
    return;
  }

  try {
    const response = await fetch("/api/restock", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        productId: product.id,
        amount: 2
      })
    });

    if (!response.ok) {
      throw new Error("Restock failed");
    }
  } catch (error) {
    console.error(error);
    showToast("Не удалось отправить restock на сервер.", "warning");
  }
}

function prependFeedItem(entry) {
  const currentItems = Array.from(elements.liveFeed.querySelectorAll(".mini-item"))
    .map(node => node.outerHTML)
    .slice(0, 5);

  const newItem = `
    <article class="mini-item">
      <strong>${escapeHtml(entry.message)}</strong>
      <time>${formatLongDate(entry.createdAt)}</time>
    </article>
  `;

  elements.liveFeed.className = "mini-list";
  elements.liveFeed.innerHTML = [newItem].concat(currentItems).join("");
}

function applyHashHighlight() {
  const targetId = window.location.hash.replace("#", "");

  if (!targetId) {
    return;
  }

  const node = document.getElementById(targetId);

  if (node) {
    node.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function setDefaultReminderTime() {
  const future = new Date(Date.now() + 60 * 60 * 1000);
  const month = String(future.getMonth() + 1).padStart(2, "0");
  const day = String(future.getDate()).padStart(2, "0");
  const hours = String(future.getHours()).padStart(2, "0");
  const minutes = String(future.getMinutes()).padStart(2, "0");
  elements.reminderTime.value = `${future.getFullYear()}-${month}-${day}T${hours}:${minutes}`;
}

function updateNetworkBanner() {
  if (navigator.onLine) {
    elements.networkBanner.hidden = true;
    return;
  }

  elements.networkBanner.hidden = false;
  elements.networkBanner.textContent = "Офлайн-режим включен. Показаны кэшированные данные.";
}

function getStockLabel(stock) {
  if (stock === 0) {
    return "Скоро релиз";
  }

  if (stock <= 2) {
    return `Мало: ${stock}`;
  }

  return `В наличии: ${stock}`;
}

function formatPrice(value) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0
  }).format(value);
}

function formatShortDate(value) {
  return new Date(value).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "short"
  });
}

function formatLongDate(value) {
  return new Date(value).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function showToast(message, tone = "") {
  const node = document.createElement("div");
  node.className = `toast ${tone ? `toast--${tone}` : ""}`.trim();
  node.textContent = message;
  elements.toastStack.appendChild(node);

  setTimeout(() => {
    node.remove();
  }, 3200);
}

function loadJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch (_error) {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function pruneExpiredReminders() {
  const now = Date.now();
  state.reminders = state.reminders.filter(reminder => reminder.scheduledFor > now - 5 * 60 * 1000);
  saveJson("sneaker-store-reminders", state.reminders);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let index = 0; index < rawData.length; index += 1) {
    outputArray[index] = rawData.charCodeAt(index);
  }

  return outputArray;
}
