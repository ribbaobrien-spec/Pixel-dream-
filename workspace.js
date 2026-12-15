(() => {
  const button = document.getElementById("mobileMenu");
  const sidebar = document.getElementById("sidebar");
  if (button && sidebar) {
    button.addEventListener("click", () => {
      const open = sidebar.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.addEventListener("click", (event) => {
      if (window.innerWidth <= 720 && sidebar.classList.contains("open") &&
          !sidebar.contains(event.target) && !button.contains(event.target)) {
        sidebar.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
      }
    });
  }
})();