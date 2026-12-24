/* Runs before first paint: marks that scripts work, and whether the moving plate should run here. */
(function () {
  var c = document.documentElement.classList, n = navigator.connection;
  c.add("js");
  if (window.WebGL2RenderingContext && window.Worker && !matchMedia("(prefers-reduced-motion: reduce)").matches && !(n && n.saveData)) { c.add("live"); }
})();
