/*! Adapted from https://github.com/xuyiqing/research-map (325f515).
 * Copyright (c) 2026 Yiqing Xu. MIT. See public/research-map/LICENSE.txt.
 */
const labels = {
  en: {
    map: "Map",
    timeline: "Timeline",
    published: "Published",
    working: "Working paper",
    viewLabel: (view, count) => view + " of " + count + " papers, grouped by theme",
    themeLabel: (name, count) => name + " (" + count + (count === 1 ? " paper)" : " papers)"),
    paperDetails: "Paper details",
    close: "Close",
    publicationHistory: (posted, year) => "Working paper " + posted + " → published " + year,
    read: "Read the paper",
  },
  chn: {
    map: "图谱",
    timeline: "时间线",
    published: "已发表",
    working: "工作论文",
    viewLabel: (view, count) => count + " 篇论文按主题排列的" + view,
    themeLabel: (name, count) => name + "（" + count + " 篇论文）",
    paperDetails: "论文详情",
    close: "关闭",
    publicationHistory: (posted, year) => posted + " 年发布工作论文，" + year + " 年发表",
    read: "查看论文",
  },
};

export function mountResearchMap(box, D, locale, imageBase) {
  const copy = labels[locale];
  const controller = new AbortController();
  const { signal } = controller;
  const currentYear = new Date().getFullYear();
  const hasWorkingPapers = D.papers.some((paper) => paper.w);
  const sideBySide = D.layouts.beside;
  const tall = D.layouts.tall;
  const compact = {
    map: { W: tall.W, H: tall.H, map: tall.map, labels: tall.labels, halos: tall.halos },
    time: { W: tall.W, H: tall.Ht, time: tall.time, ghost: tall.ghost, axis: tall.axis },
  };
  var T = D.themes, R = 8, NS = "http://www.w3.org/2000/svg", cur = {};
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var safeUrl = function (u) {  // only web, mail and same-site addresses
    if (!u) return "";
    try { var p = new URL(u, location.href).protocol; } catch { return ""; }
    return p === "http:" || p === "https:" || p === "mailto:" ? u : "";
  };
  var el = function (tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  var short = function (t) { return t.split(/[:?]/)[0]; };
  // touch screens: a dot is smaller than a fingertip, so a tap opens the nearest dot within reach, and
  // the fake hover a browser sends after a tap is ignored
  var lastTouch = 0, touchy = navigator.maxTouchPoints > 0;
  document.addEventListener("touchstart", function () { lastTouch = Date.now(); }, { passive: true, capture: true, signal });
  var fromTouch = function () { return Date.now() - lastTouch < 900; };
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && cur.esc) cur.esc(); }, { signal });
  document.addEventListener("click", function (e) { if (cur.outside && !box.contains(e.target)) cur.outside(); }, { signal });

  var render = function (mode) {
    var split = mode === "beside" || mode === "compact", B = mode === "compact" ? compact : D.layouts[mode], panes = [];
    box.innerHTML = '<div class="' + (split ? "rmap-row" : "rmap-wrap") + '"></div>' +
      '<p class="rmap-key"><span class="rmap-k"><i class="rmap-dot"></i>' + copy.published +
      (hasWorkingPapers ? '<i class="rmap-dot rmap-hollow"></i>' + copy.working : "") + '</span>' +
      (split ? "" : '<span class="rmap-views"><a href="#" data-mv="map" class="rmap-on">' + copy.map +
        '</a> \u00b7 <a href="#" data-mv="time">' + copy.timeline + '</a></span>') + "</p>";
    var host = box.firstChild;
    if (split) {
      // Let the drawing widths and the CSS gap decide when the timeline wraps to its own row.
      ["map", "time"].forEach(function (v) {
        var w = document.createElement("div");
        w.className = "rmap-wrap";
        w.style.flexBasis = mode === "compact" ? "100%" : B[v].W + "px";
        host.appendChild(w);
        panes.push(pane(w, host, B[v], v, panes));
      });
    } else panes.push(pane(host, host, B, "both", panes));
    cur.esc = function () { panes.forEach(function (q) { q.esc(); }); };
    cur.outside = function () { panes.forEach(function (q) { q.outside(); }); };
    cur.resize = function () { panes.forEach(function (q) { q.resize(); }); };
  };

  // one drawing: view "both" (the map, which switches to the timeline), "map" or "time". The card goes
  // in popHost, so a card opened on the timeline may reach over the map beside it. A pane tells the
  // other panes what the reader points at, opens or filters, and they show the same paper or theme.
  var pane = function (wrap, popHost, L, view, panes) {
    var W = L.W, H = L.H, Ht = L.Ht || L.H, M = L.map || L.time, TM = L.time || L.map, api = {};
    var others = function (fn) { panes.forEach(function (q) { if (q !== api) fn(q); }); };
    const A = L.axis || {};
    const horizontal = L.axis && !A.tall;
    const stretchTimeline = horizontal && view === "time";
    const firstYear = horizontal ? Math.min(A.y0, currentYear) : A.y0;
    const lastYear = horizontal ? Math.max(A.y1, currentYear) : A.y1;
    const yearSpan = lastYear - firstYear;
    const xOfYear = (year) => A.left + (W - A.left - A.right)
      * (yearSpan ? (year - firstYear) / yearSpan : 0.5);
    const timePosition = (point) => {
      if (!horizontal) return point;
      const [x, y] = point;
      const baseWidth = L.W - A.left - A.right;
      if (A.y0 === A.y1) return [xOfYear(A.y0) + x - A.left - baseWidth / 2, y];
      const year = A.y0 + (x - A.left) / baseWidth * (A.y1 - A.y0);
      return [xOfYear(year), y];
    };
    if (stretchTimeline) W = wrap.clientWidth || L.W;

    var venn = D.style === "overlap";
    var count = T.map(function () { return 0; });
    var P = D.papers.map(function (f) {
      var ts = f.ts || [f.th];  // every theme the paper is in; f.th, its home theme, sets its color
      ts.forEach(function (k) { count[k]++; });
      return { f: f, theme: f.th, ts: ts, nb: {} };
    });
    P.forEach(function (p, i) { p.m = M[i]; p.tm = timePosition(TM[i]); var at = view === "time" ? p.tm : p.m; p.x = at[0]; p.y = at[1]; });

    wrap.innerHTML = '<svg class="rmap-svg" viewBox="0 0 ' + W + " " + H + '" role="group" aria-label="' +
      esc(copy.viewLabel(view === "time" ? copy.timeline : copy.map, P.length)) + '"></svg>';
    var svg = wrap.querySelector("svg"), pop = document.createElement("div");
    pop.className = "rmap-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", copy.paperDetails); pop.hidden = true;
    popHost.appendChild(pop);
    if (view === "time") svg.classList.add("rmap-time");
    if (!stretchTimeline) svg.style.maxWidth = Math.round(W * 1.3) + "px";
    if (venn) svg.classList.add("rmap-venn");

    var byLine = function (f) {
      return f.a.map(function (a) { return a === D.owner ? "<b>" + esc(a) + "</b>" : esc(a); }).join(", ");
    };
    var yearOf = function (f) { return f.y && f.v.toLowerCase().indexOf(String(f.y).toLowerCase()) < 0 ? (f.v ? ", " : "") + esc(f.y) : ""; };

    // timeline scaffolding. Wide: a lane per theme (names in the left margin), years along the bottom.
    // Tall: a column per theme (names on top), years down the left side.
    var axis = el("g", { class: "rmap-axis" }, svg);
    const rules = [], yearLabels = new Map();
    if (!L.axis) {  // a map-only pane has no timeline
    } else if (A.tall) {
      T.forEach(function (t, i) {
        if (i) el("line", { x1: A.left + i * A.colw, x2: A.left + i * A.colw, y1: 4, y2: Ht - 4 }, axis);
        var e = el("text", { x: A.left + (i + .5) * A.colw, y: 16 + A.off[i], style: "fill:" + t.color + ";font-size:" + A.fs + "px", class: "rmap-lane rmap-lane-top" }, axis);
        A.names[i].forEach(function (s, j) { el("tspan", { x: A.left + (i + .5) * A.colw, dy: j ? Math.round(A.fs * 1.2) : 0 }, e).textContent = s; });
      });
      el("line", { x1: 4, x2: W - 4, y1: A.top - 6, y2: A.top - 6 }, axis);
      A.years.forEach(function ([year, y]) {
        const label = el("text", { x: A.left - 8, y: y + 4, class: "rmap-year rmap-year-side" }, axis);
        label.textContent = year;
        label.classList.toggle("rmap-year-skipped", yearSpan > 12 && (currentYear - year) % 2 !== 0);
        yearLabels.set(year, label);
      });
    } else {
      T.forEach(function (t, i) {
        rules.push(el("line", { x1: 8, y1: A.top + i * A.lane, y2: A.top + i * A.lane }, axis));
        el("text", { x: A.left - 30, y: A.top + (i + .5) * A.lane + 8, style: "fill:" + t.color, class: "rmap-lane" }, axis).textContent = t.name;
      });
      rules.push(el("line", { x1: 8, y1: A.top + T.length * A.lane, y2: A.top + T.length * A.lane }, axis));
      for (let year = firstYear; year <= lastYear; year++) {
        const label = el("text", { y: Ht - 18, class: "rmap-year" }, axis);
        label.textContent = year;
        yearLabels.set(year, label);
      }
    }
    let yearLabelWidth;
    const updateYearAxis = () => {
      if (!horizontal) return;
      const scale = svg.getBoundingClientRect().width / W;
      if (!yearLabelWidth) yearLabelWidth = yearLabels.get(currentYear).getComputedTextLength();
      const yearSpacing = (W - A.left - A.right) * scale / Math.max(yearSpan, 1);
      const skipYears = yearSpacing < yearLabelWidth * scale + 8;
      rules.forEach((rule) => rule.setAttribute("x2", W - 8));
      yearLabels.forEach((label, year) => {
        label.setAttribute("x", xOfYear(year));
        label.classList.toggle("rmap-year-skipped", skipYears && (currentYear - year) % 2 !== 0);
      });
    };
    const yearGuide = L.axis ? el("line", {
      class: "rmap-year-guide",
      display: "none",
      "aria-hidden": "true",
      ...(horizontal ? { y1: A.top, y2: A.top + T.length * A.lane } : { x1: A.left, x2: W - 4 }),
    }, axis) : null;
    let emphasizedYear;

    var haloG = el("g", { class: "rmap-halos" }, svg), bandG = el("g", { class: "rmap-bands" }, svg);
    var linkG = el("g", {}, svg), labelG = el("g", {}, svg), ghostG = el("g", { class: "rmap-ghost" }, svg);
    var nodeG = el("g", {}, svg), hoverG = el("g", {}, svg);

    var tapNearest = function (ev) {
      var m = svg.getScreenCTM(); if (!m) return false;
      var pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
      var best = -1, bd = (R * 3.2) * (R * 3.2);
      P.forEach(function (p, j) { var dx = p.x - pt.x, dy = p.y - pt.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = j; } });
      if (best < 0) return false;
      if (pinned === best) closePop(); else openPop(best);
      return true;
    };

    // a click on a bubble or a theme name shows only that theme; a second click shows all again
    var themeOn = null, held = null;  // held: a paper whose card is open in the other pane
    var setTheme = function (k) {
      if (pinned !== null) { pinned = null; pop.hidden = true; }
      held = null;
      themeOn = k;
      svg.classList.toggle("rmap-dim", k !== null);
      P.forEach(function (p) { p.g.classList.toggle("rmap-on", p.ts.indexOf(k) >= 0); });
      labels.forEach(function (e, j) { e.classList.toggle("rmap-on", j === k); });
    };
    var showTheme = function (k) {
      closePop();
      var to = themeOn === k ? null : k;
      setTheme(to);
      others(function (q) { q.peerTheme(to); });
    };
    (L.halos || []).forEach(function (h, k) {
      var c = el("circle", { class: "rmap-halo", cx: h.x, cy: h.y, r: h.r, style: "fill:" + T[k].color + ";stroke:" + T[k].color }, haloG);
      el("title", {}, c).textContent = copy.themeLabel(T[k].name, count[k]);
      c.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (touchy && fromTouch() && tapNearest(ev)) return;
        showTheme(k);
      });
    });
    // one soft band per pair of linked themes, thicker for more links; paper-to-paper lines show only for
    // the paper you point at
    var pair = {};
    if (!venn && L.halos) D.links.forEach(function (l) {  // overlapping circles need no bands
      var a = P[l[0]], b = P[l[1]];
      if (a.theme === b.theme) return;
      var k = Math.min(a.theme, b.theme) + "-" + Math.max(a.theme, b.theme);
      pair[k] = (pair[k] || 0) + 1;
    });
    Object.keys(pair).forEach(function (k) {
      var ab = k.split("-").map(Number), h1 = L.halos[ab[0]], h2 = L.halos[ab[1]];
      var dx = h2.x - h1.x, dy = h2.y - h1.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
      var x1 = h1.x + ux * h1.r, y1 = h1.y + uy * h1.r, x2 = h2.x - ux * h2.r, y2 = h2.y - uy * h2.r;
      var bend = 0.12 * (d - h1.r - h2.r), cx = (x1 + x2) / 2 - uy * bend, cy = (y1 + y2) / 2 + ux * bend;
      el("path", { class: "rmap-band", d: "M" + x1 + "," + y1 + " Q" + cx + "," + cy + " " + x2 + "," + y2,
                   "stroke-width": Math.min(1 + 1.1 * pair[k], 14) }, bandG);
    });
    var labels = !L.labels ? [] : T.map(function (t, k) {
      var lb = L.labels[k], lines = lb.lines || [t.name], size = (lb.size || 13.5) * (view === "map" ? 0.9 : 1), an = lb.anchor || "middle";
      var wd = Math.max.apply(null, lines.map(function (s) { return s.length; })) * size * 0.56;
      var lo = an === "start" ? 6 : an === "end" ? wd + 6 : wd / 2 + 6, hi = an === "start" ? W - wd - 6 : an === "end" ? W - 6 : W - wd / 2 - 6;
      var x = Math.min(Math.max(lb.x, lo), hi);
      var e = el("text", { class: "rmap-label", x: x, y: lb.y, style: "fill:" + t.color }, labelG);
      e.style.fontSize = size + "px";
      e.style.textAnchor = an;
      lines.forEach(function (s, i) { el("tspan", { x: x, dy: i ? size * 1.15 : 0 }, e).textContent = s; });
      e.addEventListener("click", function (ev) { ev.stopPropagation(); showTheme(k); });
      return e;
    });

    var pinned = null, links = [];
    P.forEach(function (p, i) {
      var c = T[p.theme].color;
      var g = el("g", { class: "rmap-node", transform: "translate(" + p.x + "," + p.y + ")", tabindex: 0, role: "button",
                        "aria-label": p.f.t + (p.f.y ? " (" + p.f.y + ")" : "") }, nodeG);
      el("circle", { r: R, style: "fill:" + (p.f.w ? "#fff" : c) + ";stroke:" + c }, g);  // inline, so the host page's CSS cannot recolor it
      // hover: the title at once; the card only on a click or tap
      g.addEventListener("mouseenter", function () {
        if (fromTouch()) return;
        if (pinned === null && themeOn === null && held === null) focus(i); else hoverLabel(p);
        nudge(i);
        others(function (q) { q.peerHover(i); });
      });
      g.addEventListener("mouseleave", function () {
        if (fromTouch()) return;
        nudge(null);
        if (pinned === null && themeOn === null && held === null) unfocus(); else hoverG.textContent = "";
        others(function (q) { q.peerLeave(); });
      });
      var toggle = function () { if (pinned === i) closePop(); else openPop(i); };
      g.addEventListener("click", function (ev) { ev.stopPropagation(); toggle(); });
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); } });
      p.g = g;
    });
    svg.addEventListener("click", function (ev) {
      if (touchy && fromTouch() && tapNearest(ev)) return;
      if (pinned !== null) closePop();
      else if (held !== null) others(function (q) { q.closePop(); });
      else if (themeOn !== null) showTheme(themeOn);
    });

    D.links.forEach(function (l) {
      var a = l[0], b = l[1];
      var e = el("line", { class: "rmap-link", "stroke-width": 0.6 + 5 * l[2] }, linkG);
      P[a].nb[b] = l[3]; P[b].nb[a] = l[3];
      links.push({ a: a, b: b, e: e });
    });
    const placeYearGuide = () => {
      if (!emphasizedYear) return;
      const p = P[hot];
      const coordinate = horizontal ? p.x + p.dx : p.y + p.dy;
      yearGuide.setAttribute(horizontal ? "x1" : "y1", coordinate);
      yearGuide.setAttribute(horizontal ? "x2" : "y2", coordinate);
    };
    var place = function () {
      P.forEach(function (p) { p.g.setAttribute("transform", "translate(" + (p.x + p.dx) + "," + (p.y + p.dy) + ")"); });
      placeYearGuide();
      links.forEach(function (l) {
        var a = P[l.a], b = P[l.b];
        l.e.setAttribute("x1", a.x + a.dx); l.e.setAttribute("y1", a.y + a.dy);
        l.e.setAttribute("x2", b.x + b.dx); l.e.setAttribute("y2", b.y + b.dy);
      });
    };

    // the dots drift a little away from the pointer as it moves through them; a hovered dot grows and its
    // neighbours step aside; all settle back when the pointer leaves
    var GROW = 1.6, PUSH = 9, REACH = 46, DRIFT = 5, FIELD = 60, hot = null;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    P.forEach(function (p) { p.dx = p.dy = p.tx = p.ty = 0; });
    var easing = false;
    var ease = function () {
      var moving = false;
      P.forEach(function (p) {
        p.dx += (p.tx - p.dx) * 0.14; p.dy += (p.ty - p.dy) * 0.14;
        if (Math.abs(p.tx - p.dx) > 0.05 || Math.abs(p.ty - p.dy) > 0.05) moving = true; else { p.dx = p.tx; p.dy = p.ty; }
      });
      place();
      easing = moving;
      if (moving) requestAnimationFrame(ease);
    };
    var kick = function () { if (!easing) { easing = true; requestAnimationFrame(ease); } };
    // a dot drifts away from the pointer, most at a third of FIELD and not at all right under it, so a dot
    // never slips away from the pointer that reaches for it
    var drift = function (mx, my) {
      if (still || hot !== null) return;
      P.forEach(function (q) {
        q.tx = q.ty = 0;
        if (mx === null) return;
        var ex = q.x - mx, ey = q.y - my, d = Math.sqrt(ex * ex + ey * ey) || 1;
        if (d >= FIELD) return;
        var u = d / FIELD, f = DRIFT * 6.75 * u * (1 - u) * (1 - u);
        q.tx = ex / d * f; q.ty = ey / d * f;
      });
      kick();
    };
    svg.addEventListener("mousemove", function (ev) {
      var m = svg.getScreenCTM();
      if (!m) return;
      var pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
      drift(pt.x, pt.y);
    });
    svg.addEventListener("mouseleave", function () { drift(null, null); });
    var nudge = function (i) {
      hot = i;
      if (yearGuide && svg.classList.contains("rmap-time")) {
        emphasizedYear?.classList.remove("rmap-year-active");
        emphasizedYear = null;
        if (i !== null) {
          const year = P[i].f.y;
          emphasizedYear = yearLabels.get(/^\d+$/.test(year) ? Number(year) : A.y1);
          emphasizedYear?.classList.add("rmap-year-active");
        }
        if (emphasizedYear) {
          placeYearGuide();
          yearGuide.removeAttribute("display");
        } else {
          yearGuide.setAttribute("display", "none");
        }
      }
      P.forEach(function (q, j) {
        q.g.classList.toggle("rmap-hot", j === i);
        q.tx = q.ty = 0;
        if (i === null || j === i || still) return;
        var ex = q.x - P[i].x, ey = q.y - P[i].y, d = Math.sqrt(ex * ex + ey * ey) || 1;
        if (d >= REACH) return;
        var f = PUSH * (1 - d / REACH) * (1 - d / REACH) + (d < R * GROW + R ? R * GROW + R + 2 - d : 0);
        q.tx = ex / d * f; q.ty = ey / d * f;
      });
      kick();
    };

    var hoverLabel = function (p) {
      hoverG.textContent = "";
      var s = p.f.h || short(p.f.t);  // a long title's short handle (papers.yaml, handle:)
      var t = el("text", { class: "rmap-hover", x: p.x, y: p.y - R * GROW - 5, "text-anchor": "middle" }, hoverG);
      t.textContent = s.length > 60 ? s.slice(0, 58) + "\u2026" : s;
      // keep it inside the box: shorten it if it is wider than the box, then slide it in from the edge
      var w = t.getComputedTextLength ? t.getComputedTextLength() : 0;
      while (w > W - 8 && s.length > 8) { s = s.slice(0, Math.floor(s.length * (W - 8) / w) - 1); t.textContent = s + "\u2026"; w = t.getComputedTextLength(); }
      if (w) t.setAttribute("x", Math.min(Math.max(p.x, w / 2 + 4), W - w / 2 - 4));
    };
    var focus = function (i, quiet) {  // quiet: no title (the reader points at the paper in the other pane)
      var p = P[i];
      svg.classList.add("rmap-dim");
      P.forEach(function (q, j) { q.g.classList.toggle("rmap-on", j === i || p.nb[j] !== undefined); });
      links.forEach(function (l) { l.e.classList.toggle("rmap-on", l.a === i || l.b === i); });
      if (quiet) hoverG.textContent = ""; else hoverLabel(p);
      showPosted(i);
    };
    // on the timeline, a published paper with posted: also shows the year it first came out (a hollow
    // dot in a slot kept free for it), joined to the published dot by a curve
    var G = {};
    (L.ghost || []).forEach(function (g) { G[g[0]] = [g[1], g[2]]; });
    var showPosted = function (i) {
      ghostG.textContent = "";
      if (!G[i] || !svg.classList.contains("rmap-time")) return;
      var g = timePosition(G[i]), p = P[i];
      // an arc that bows over the dots between the two years (to the left of them on the tall timeline)
      var c = T[p.theme].color, x = p.tm[0], y = p.tm[1];
      var bow = Math.min(0.22 * Math.hypot(x - g[0], y - g[1]) + 8, A.tall ? 0.45 * A.colw : 0.45 * A.lane);
      var d = "M" + g[0] + "," + g[1] + " Q" + (A.tall ? Math.min(g[0], x) - 2 * bow + "," + (g[1] + y) / 2
                                                        : (g[0] + x) / 2 + "," + (Math.min(g[1], y) - 2 * bow)) + " " + x + "," + y;
      el("path", { d: d, style: "stroke:" + c }, ghostG);
      el("circle", { cx: g[0], cy: g[1], r: R, style: "stroke:" + c }, ghostG);
    };
    var unfocus = function () {
      hoverG.textContent = ""; ghostG.textContent = "";
      svg.classList.remove("rmap-dim");
      P.forEach(function (p) { p.g.classList.remove("rmap-on"); });
      links.forEach(function (l) { l.e.classList.remove("rmap-on"); });
    };

    // the card: opens beside the dot, inside the map's box, never over the dot
    var openPop = function (i) {
      var p = P[i], f = p.f, u = safeUrl(f.u), img = safeUrl(f.f);
      if (themeOn !== null) { themeOn = null; labels.forEach(function (e) { e.classList.remove("rmap-on"); }); }
      pinned = i; held = null; focus(i);
      others(function (q) { q.peerPin(i); });
      pop.innerHTML =
        '<button type="button" class="rmap-x" aria-label="' + copy.close + '">\u00d7</button>' +
        '<div class="rmap-head">' + (img ? '<img src="' + esc(/^(https?:|\/)/i.test(img) ? img : imageBase + img) + '" alt="">' : "") +
        '<div><span class="rmap-tag">' + p.ts.map(function (k) { return '<span style="color:' + esc(T[k].color) + '">' + esc(T[k].name) + "</span>"; }).join(" \u00b7 ") + "</span>" +
        (u ? '<a class="rmap-t" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(f.t) + "</a>" : '<span class="rmap-t">' + esc(f.t) + "</span>") +
        '<div class="rmap-au">' + byLine(f) + '</div><div class="rmap-ve"><em>' + esc(f.v) + "</em>" + yearOf(f) + "</div>" +
        (f.ps ? '<div class="rmap-ve">' + esc(copy.publicationHistory(f.ps, f.y)) + "</div>" : "") + "</div></div>" +
        (f.s ? '<p class="rmap-s">' + esc(f.s) + "</p>" : f.ab ? '<p class="rmap-ab">' + esc(f.ab) + "</p>" : "") +
        (u ? '<p class="rmap-go"><a href="' + esc(u) + '" target="_blank" rel="noopener">' + copy.read + ' \u2197</a></p>' : "");
      pop.hidden = false;
      pop.querySelector(".rmap-x").addEventListener("click", function (e) { e.stopPropagation(); closePop(); });
      placePop(p);
    };
    pop.addEventListener("click", function (e) { e.stopPropagation(); });
    var placePop = function (p) {
      var r = svg.getBoundingClientRect(), w = popHost.getBoundingClientRect(), k = r.width / W;
      var x = r.left - w.left + (p.x + p.dx) * k, y = r.top - w.top + (p.y + p.dy) * k, pw = pop.offsetWidth, ph = pop.offsetHeight, gap = R * k + 14;
      // beside the dot if a side has room; otherwise above or below it
      var side = x + gap + pw <= w.width ? x + gap : x - gap - pw >= 0 ? x - gap - pw : null, top;
      if (side !== null) top = Math.max(0, Math.min(y - 40, w.height - ph));
      else {
        side = Math.max(0, Math.min(x - pw / 2, w.width - pw));
        var dn = y + R * GROW * k + 10, up = y - (R * GROW * k + 24) - ph;
        top = dn + ph <= w.height || up < 0 && w.height - y >= y ? dn : up;
      }
      pop.style.left = side + "px";
      pop.style.top = top + "px";
    };
    var closePop = function () {
      var was = pinned;
      pinned = null; pop.hidden = true; unfocus();
      if (was !== null) others(function (q) { q.peerUnpin(); });
    };

    // Map / Timeline
    var animate = function (to, done) {
      var from = P.map(function (p) { return [p.x, p.y]; }), t0 = performance.now(), dur = still ? 1 : 650;
      var step = function (now) {
        if (!svg.isConnected) return;
      var u = Math.min(1, (now - t0) / dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        P.forEach(function (p, i) { p.x = from[i][0] + (to[i][0] - from[i][0]) * e; p.y = from[i][1] + (to[i][1] - from[i][1]) * e; });
        place();
        if (u < 1) requestAnimationFrame(step); else if (done) done();
      };
      requestAnimationFrame(step);
    };
    // the map and the timeline may differ in height: grow the box before the dots move, shrink it after
    var setH = function (h) { svg.setAttribute("viewBox", "0 0 " + W + " " + h); };
    box.querySelectorAll("[data-mv]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        box.querySelectorAll("[data-mv]").forEach(function (b) { b.classList.toggle("rmap-on", b === a); });
        closePop(); nudge(null);
        if (themeOn !== null) showTheme(themeOn);
        var time = a.dataset.mv === "time";
        svg.classList.toggle("rmap-time", time);
      svg.setAttribute("aria-label", copy.viewLabel(time ? copy.timeline : copy.map, P.length));
        var h = time ? Ht : H, now = +svg.getAttribute("viewBox").split(" ")[3];
        if (h > now) setH(h);
        animate(P.map(function (p) { return time ? p.tm : p.m; }), function () { setH(h); });
      });
    });
    // what the other pane asks for
    api.peerHover = function (i) { if (pinned === null && themeOn === null && held === null) focus(i, true); nudge(i); };
    api.peerLeave = function () { nudge(null); if (pinned === null && themeOn === null && held === null) unfocus(); };
    api.peerPin = function (i) { setTheme(null); held = i; focus(i, true); };
    api.peerUnpin = function () { held = null; if (pinned === null && themeOn === null) unfocus(); };
    api.peerTheme = function (k) { unfocus(); setTheme(k); };
    api.closePop = function () { closePop(); };
    api.esc = function () { if (pinned !== null) closePop(); else if (themeOn !== null) showTheme(themeOn); };
    api.outside = function () { if (pinned !== null) closePop(); };
    api.resize = function () {
      const width = stretchTimeline ? wrap.clientWidth || L.W : W;
      if (width !== W) {
        W = width;
        setH(H);
        P.forEach((p, i) => {
          p.tm = timePosition(TM[i]);
          p.x = p.tm[0];
        });
        place();
        const active = pinned ?? held ?? hot;
        if (active !== null) {
          showPosted(active);
          if (hoverG.firstChild) hoverLabel(P[active]);
        }
      }
      updateYearAxis();
      if (pinned !== null) placePop(P[pinned]);
    };
    updateYearAxis();
    place();
    return api;
  };

  // Use the tall drawings when a single wide pane would no longer fit. Wrapping the wide panes
  // is handled by CSS so crossing the combined width keeps the paper cards and filters active.
  var mode = null;
  var fit = function () {
    var width = box.clientWidth, m;
    if (sideBySide) {
      m = width < Math.max(sideBySide.map.W, sideBySide.time.W) ? "compact" : "beside";
    } else {
      var cut = mode === "wide" ? 580 : mode === "tall" ? 620 : 600;
      m = width < cut ? "tall" : "wide";
    }
    if (m !== mode) { mode = m; render(m); }
    else cur.resize();
  };
  fit();
  const observer = window.ResizeObserver ? new ResizeObserver(fit) : null;
  if (observer) observer.observe(box);
  else window.addEventListener("resize", fit, { signal });

  return () => {
    observer?.disconnect();
    controller.abort();
    box.replaceChildren();
  };
}
