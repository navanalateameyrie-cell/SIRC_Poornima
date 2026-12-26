/* SIRC 2026 — "Thank You · Elected SIRC Member (2027–2030)" popup
   Auto-shows once per browser session on any public page. Pairs with thank-you-popup.css.
   Skipped on /admin-broadcast and /coming-soon. */
(function () {
  "use strict";

  var path = (location.pathname || "").toLowerCase();
  if (path.indexOf("admin-broadcast") !== -1 || path.indexOf("coming-soon") !== -1) return;

  // Show once per browser session (change 'session' -> localStorage for once-ever)
  var SEEN_KEY = "nn_ty_sirc_2027_seen";
  try { if (sessionStorage.getItem(SEEN_KEY)) return; } catch (e) {}

  var CARD =
    '<div class="nn-ty-card" role="document">' +
      '<button class="nn-ty-close" type="button" aria-label="Close">&times;</button>' +
      '<img class="nn-ty-photo" src="/candidate-head.webp" alt="CS Poornima N S" loading="eager" />' +
      '<div class="nn-ty-thanks">Thank You</div>' +
      '<p class="nn-ty-body">I am deeply grateful to all the members for reposing their trust and bestowing me with the honour of being elected as a</p>' +
      '<div class="nn-ty-badge"><span class="t">SIRC MEMBER</span><span class="y">(2027 &ndash; 2030)</span></div>' +
      '<p class="nn-ty-body">Your overwhelming support and confidence in me is truly humbling and inspiring.</p>' +
      '<p class="nn-ty-body">I remain committed to working with sincerity, integrity and dedication towards the growth of our profession and serving the ICSI fraternity in the Southern Region.</p>' +
      '<div class="nn-ty-rule"></div>' +
      '<div class="nn-ty-name">CS Poornima N S</div>' +
      '<button class="nn-ty-continue" type="button">Continue to Website</button>' +
      '<div class="nn-credit">Website &amp; Digital Support by ' +
        '<a href="https://www.navanala.com/" target="_blank" rel="noopener noreferrer">NavaNala Technologies Private Limited</a>' +
      '</div>' +
    '</div>';

  function build() {
    if (document.getElementById("nnTyOverlay")) return;
    var ov = document.createElement("div");
    ov.className = "nn-ty-overlay";
    ov.id = "nnTyOverlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Thank you message from CS Poornima N S");
    ov.innerHTML = CARD;
    document.body.appendChild(ov);

    var closed = false;
    function close() {
      if (closed) return; closed = true;
      ov.classList.remove("nn-open");
      try { document.documentElement.style.overflow = ""; } catch (e) {}
      document.removeEventListener("keydown", onKey);
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 280);
    }
    function onKey(e) { if (e.key === "Escape" || e.keyCode === 27) close(); }

    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    var x = ov.querySelector(".nn-ty-close"); if (x) x.addEventListener("click", close);
    var cont = ov.querySelector(".nn-ty-continue"); if (cont) cont.addEventListener("click", close);
    document.addEventListener("keydown", onKey);

    requestAnimationFrame(function () {
      ov.classList.add("nn-open");
      try { document.documentElement.style.overflow = "hidden"; } catch (e) {}
    });

    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
