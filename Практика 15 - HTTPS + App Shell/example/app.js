const routes = {
  "/": renderHome,
  "/catalog": renderCatalog,
  "/cart": renderCart
};

function navigate(path) {
  history.pushState({}, "", path);
  renderPage(path);
}

function renderPage(path) {
  const view = routes[path] || renderHome;
  document.getElementById("app-content").innerHTML = view();
}

