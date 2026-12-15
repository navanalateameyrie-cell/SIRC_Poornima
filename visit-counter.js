/* SIRC 2026 — shared site-wide visitor counter client
 * Connects both / (index.html) and /know-your-polling-booth-2026 to the
 * single shared Redis/Upstash key ('sirc_visits') via /api/count.
 */
(function () {
  "use strict";
  try {
    var elc = document.getElementById("visitCount");
    var wrap = document.getElementById("visitWrap");
    if (!elc || !wrap) return;

    var VISIT_DAY_KEY = "sirc_last_visit";
    var CACHE_KEY = "sirc_last_count";
    var today = new Date().toISOString().slice(0, 10);

    function showCount(n) {
      if (typeof n !== "number" || !isFinite(n)) return;
      try {
        elc.textContent = n.toLocaleString("en-IN");
      } catch (e) {
        elc.textContent = String(n);
      }
      wrap.style.display = "";
    }

    function showCached() {
      try {
        var cached = Number(localStorage.getItem(CACHE_KEY));
        if (cached > 0 && isFinite(cached)) showCount(cached);
      } catch (e) {}
    }

    var isHit = true;
    try {
      if (localStorage.getItem(VISIT_DAY_KEY) === today) isHit = false;
    } catch (e) {}

    fetch("/api/count" + (isHit ? "?hit=1" : ""), {
      method: isHit ? "POST" : "GET",
      cache: "no-store"
    })
      .then(function (r) {
        if (!r || !r.ok) throw new Error("count-http");
        return r.json();
      })
      .then(function (d) {
        if (d && typeof d.count === "number" && isFinite(d.count)) {
          showCount(d.count);
          try {
            localStorage.setItem(CACHE_KEY, String(d.count));
            if (isHit) localStorage.setItem(VISIT_DAY_KEY, today);
          } catch (e) {}
        } else {
          showCached();
        }
      })
      .catch(function () {
        showCached();
      });
  } catch (err) {}
})();
