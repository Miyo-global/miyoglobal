/* Picture menus open with CSS (hover, focus). This closes them: Escape, or following a link without a page load. */
(function () {
  function close(item) {
    if (!item) return;
    item.setAttribute("data-closed", "");
    var reopen = function () { item.removeAttribute("data-closed"); item.removeEventListener("mouseleave", reopen); item.removeEventListener("focusout", out); };
    var out = function (e) { if (!item.contains(e.relatedTarget) && !item.matches(":hover")) reopen(); };
    item.addEventListener("mouseleave", reopen);
    item.addEventListener("focusout", out);
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".nav-item:is(:hover, :focus-within)").forEach(function (item) {
      if (item.querySelector(".mega a:focus")) item.querySelector(".nav-link").focus();
      close(item);
    });
  });
  document.addEventListener("click", function (e) { if (e.target.closest) close(e.target.closest(".nav-item")); });
})();
