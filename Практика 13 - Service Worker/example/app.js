if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    await navigator.serviceWorker.register("/sw.js");
    console.log("Service Worker магазина кроссовок зарегистрирован");
  });
}

