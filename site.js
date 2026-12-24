/* Menu, contact address, and small helpers. No tracking. */
(function () {
  "use strict";
  var b = document.querySelector(".burger"), m = document.getElementById("menu");
  function set(o) { m.classList.toggle("open", o); b.setAttribute("aria-expanded", o ? "true" : "false"); }
  if (b && m) {
    b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
    m.addEventListener("click", function (e) { if (e.target.closest("a")) { set(false); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && m.classList.contains("open")) { set(false); b.focus(); } });
    document.addEventListener("click", function (e) { if (m.classList.contains("open") && !e.target.closest(".top")) { set(false); } });
  }
  /* The address is put together here so it is not sitting in the page for scrapers. */
  document.querySelectorAll("[data-mail]").forEach(function (s) {
    var at = String.fromCharCode(64), v = ["info", ["eyetoad", "com"].join(".")].join(at), a = document.createElement("a");
    a.href = "mailto:" + v; a.textContent = v; s.textContent = ""; s.appendChild(a);
  });
  /* A finished proof sheet can be carried over to the form, but only when the visitor asks. */
  var t = document.getElementById("notes");
  if (t) { try { var p = sessionStorage.getItem("proof-sheet"); if (p && !t.value) { t.value = p.slice(0, 3500); sessionStorage.removeItem("proof-sheet"); } } catch (e) { /* private mode */ } }
})();
