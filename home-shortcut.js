/* Pixel Dream Home keyboard shortcut: Ctrl+H (or Cmd+H on Mac). */
(() => {
  "use strict";
  document.addEventListener("keydown", (event) => {
    const isHomeShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "h";
    if (!isHomeShortcut || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const homeTab = document.getElementById("homeWorkspaceTab");
    if (homeTab) homeTab.click();
  });
})();
