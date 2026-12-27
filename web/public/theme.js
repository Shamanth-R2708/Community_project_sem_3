// Runs before the first paint, so a dark screen never flashes white.
(function () {
  var t = null;
  try { t = localStorage.getItem('theme'); } catch (e) { /* private window */ }
  var asked = /[?&]theme=(dark|light)/.exec(location.search);
  if (asked) t = asked[1];
  if (!t) t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
})();
