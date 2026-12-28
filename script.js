(function () {
  var $ = function (id) { return document.getElementById(id); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- 深色模式 ----
  $("theme").addEventListener("click", function () {
    var root = document.documentElement;
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  // ---- 打字效果 ----
  (function () {
    var el = $("tagline"), text = el.textContent, i = 0;
    if (still) return;
    el.parentNode.setAttribute("aria-label", text);
    el.innerHTML = '<span></span><span class="caret"></span><span class="rest"></span>';
    var timer = setInterval(function () {
      i++;
      el.children[0].textContent = text.slice(0, i);
      el.children[2].textContent = text.slice(i);
      if (i >= text.length) { clearInterval(timer); el.textContent = text; }
    }, 32);
  })();

  // ---- 新闻：年份切换 ----
  (function () {
    var LATEST_COUNT = 5; // LATEST 默认显示几条
    var items = Array.from(document.querySelectorAll("#news-list > li"));
    var tabs = $("news-tabs"), more = $("news-more"), current = "LATEST", expanded = false;
    var yearOf = function (li) { return li.querySelector(".news-date").textContent.match(/\d{4}/)[0]; };
    function render() {
      var latest = current === "LATEST";
      items.forEach(function (li, i) { li.hidden = latest ? !expanded && i >= LATEST_COUNT : yearOf(li) !== current; });
      Array.from(tabs.children).forEach(function (b) { b.setAttribute("aria-pressed", String(b.textContent === current)); });
      more.hidden = !latest || items.length <= LATEST_COUNT;
      more.textContent = expanded ? "Show Less" : "Show More";
    }
    ["LATEST"].concat(Array.from(new Set(items.map(yearOf))).sort().reverse()).forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = name;
      b.addEventListener("click", function () { current = name; expanded = false; render(); });
      tabs.appendChild(b);
    });
    more.addEventListener("click", function () { expanded = !expanded; render(); });
    render();
  })();

  // ---- 长列表折叠：data-show 是默认显示几条 ----
  function collapse(list, n, label) {
    var items = Array.from(list.children).filter(function (li) { return !li.classList.contains("secret"); });
    if (items.length <= n + 1) return; // 只多一条就不折叠
    var open = false, b = document.createElement("button");
    b.type = "button"; b.className = "more";
    function render() {
      items.forEach(function (li, i) { li.hidden = !open && i >= n; });
      b.textContent = open ? "Show Less" : label(items.length);
      b.setAttribute("aria-expanded", String(open));
    }
    b.addEventListener("click", function () { open = !open; render(); });
    list.after(b); render();
  }
  document.querySelectorAll(".xp-list").forEach(function (l) { collapse(l, +l.dataset.show, function () { return "Show More"; }); });
  document.querySelectorAll(".papers").forEach(function (l) { collapse(l, 5, function (n) { return "Show all " + n; }); });

  // ---- OCT 分层图 ----
  var bands = [];
  (function () {
    var fills = ["#8b8494", "#5d5666", "#79717f", "#3f3948", "#857c8a", "#6a6272"];
    var pit = [122, 82, 46, 20, 8, 2, 0]; // 中央凹处每条边界下沉多少
    var edge = function (i, x) {
      return 52 + i * 52 + pit[i] * Math.exp(-Math.pow((x - 640) / 95, 2)) + 2.2 * Math.sin(x / 47 + i) + 1.3 * Math.sin(x / 19 + i * 2);
    };
    var xs = []; for (var x = 0; x <= 1000; x += 10) xs.push(x);
    var line = function (i, r) { var a = r ? xs.slice().reverse() : xs; return a.map(function (x) { return x + " " + edge(i, x).toFixed(1); }).join(" L"); };
    var s = '<defs><filter id="speckle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .55" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -.55"/></filter></defs>';
    for (var i = 0; i < 6; i++) s += '<path class="band" d="M' + line(i) + " L" + line(i + 1, true) + 'Z"/>';
    s += '<rect width="1000" height="400" filter="url(#speckle)" opacity=".75"/>';
    $("oct-svg").innerHTML = s;
    bands = Array.from(document.querySelectorAll("#oct-svg .band"));
    bands.forEach(function (b, i) { b.dataset.fill = fills[i]; });
  })();
  var tabs = Array.from(document.querySelectorAll(".oct-tabs button")), sel = 0;
  function paint(hover) {
    bands.forEach(function (b, i) { b.style.fill = i === sel ? "#d8560f" : i === hover ? "#a3745c" : b.dataset.fill; });
  }
  function pick(i, focus) {
    sel = i;
    tabs.forEach(function (t, j) {
      t.setAttribute("aria-selected", String(i === j));
      t.tabIndex = i === j ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = i !== j;
    });
    if (focus) tabs[i].focus();
    paint();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(i); });
    t.addEventListener("mouseenter", function () { paint(i); });
    t.addEventListener("mouseleave", function () { paint(); });
    t.addEventListener("keydown", function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); }
    });
  });
  pick(0);
  document.querySelectorAll("[data-tab]").forEach(function (a) {
    a.addEventListener("click", function () { pick(tabs.indexOf($("tab-" + a.dataset.tab))); });
  });

  // ---- 首屏两张小动画（点击重播） ----
  function kg() {
    var left = [["Cup-to-disc ratio", 24], ["Rim thinning", 52], ["RNFL defect", 80], ["Disc hemorrhage", 108]];
    var s = "";
    left.forEach(function (n, i) {
      s += '<path class="draw" pathLength="1" style="--w:' + (0.3 + i * 0.25) + 's" d="M140 ' + n[1] + " C185 " + n[1] + " 185 66 226 66" + '" fill="none" stroke="#ff9a5c" stroke-width="1.6"/>';
      s += '<g class="pop" style="--w:' + i * 0.25 + 's"><circle cx="136" cy="' + n[1] + '" r="4.5" fill="#ffc08f"/><text x="124" y="' + (n[1] + 4) + '" text-anchor="end">' + n[0] + "</text></g>";
    });
    s += '<g class="pop" style="--w:1.4s"><circle cx="262" cy="66" r="36" fill="#d8560f"/><text x="262" y="63" text-anchor="middle" style="fill:#fff;font-weight:700">Glaucoma</text><text x="262" y="78" text-anchor="middle" style="fill:#fff;font-weight:700">risk</text></g>';
    $("fig-kg").innerHTML = s;
  }
  function vessel() {
    var seed = 11, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var s = '<rect width="360" height="130" fill="#5a2110"/><circle cx="238" cy="68" r="26" fill="#3d140b"/>';
    function grow(x, y, a, w, t, depth) {
      var d = "M" + x.toFixed(1) + " " + y.toFixed(1), n = 5 + Math.floor(rnd() * 3), px, py;
      for (var i = 0; i < n; i++) {
        a += (rnd() - 0.5) * 0.42; px = x; py = y;
        x += Math.cos(a) * 11; y += Math.sin(a) * 9;
        d += " Q" + px.toFixed(1) + " " + py.toFixed(1) + " " + ((px + x) / 2).toFixed(1) + " " + ((py + y) / 2).toFixed(1);
      }
      d += " L" + x.toFixed(1) + " " + y.toFixed(1);
      s += '<path class="draw" pathLength="1" style="--w:' + t.toFixed(2) + 's;--d:.45s" d="' + d + '" fill="none" stroke="#ffb27d" stroke-linecap="round" stroke-width="' + w.toFixed(1) + '"/>';
      if (depth) { grow(x, y, a - 0.25 - rnd() * 0.35, w * 0.68, t + 0.4, depth - 1); grow(x, y, a + 0.25 + rnd() * 0.35, w * 0.62, t + 0.4, depth - 1); }
    }
    [-0.75, 0.75, -2.3, 2.3].forEach(function (a) { grow(92, 65, a, 3.6, 0.1, 3); });
    s += '<circle cx="92" cy="65" r="13" fill="#ffd9a8"/><circle cx="92" cy="65" r="6" fill="#fff3dd"/>';
    $("fig-vessel").innerHTML = s;
  }
  kg(); vessel();
  $("fig-kg").addEventListener("click", kg);
  $("fig-vessel").addEventListener("click", vessel);

  // ---- 彩蛋：连点 5 次 ----
  function egg(trigger, target) {
    var clicks = 0;
    trigger.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      if (++clicks >= 5) target.classList.add("on");
    });
    trigger.addEventListener("mouseleave", function () { clicks = 0; target.classList.remove("on"); });
  }
  egg($("avatar"), $("avatar"));
  egg($("nasa-trigger"), $("nasa-secret"));
})();
