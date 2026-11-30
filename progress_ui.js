/* Local practice overview. Reads only the browser's own localStorage keys listed in <script type="application/json" id="pg-config">.
   Counts typed entries whose field id is listed for that page, and whether "check all" was run. No network, no account, no identity, no scores. */
(function () {
  "use strict";
  var cfgEl = document.getElementById("pg-config"), root = document.getElementById("pg-root");
  if (!cfgEl || !root) return;
  var list = JSON.parse(cfgEl.textContent), anyBlocked = false;
  function el(tag, attrs, text) { var e = document.createElement(tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; }
  /* states: none (nothing stored), ok, malformed (stored text that is not a usable saved record), blocked (the browser refused access to storage) */
  function read(u) {
    var raw;
    try { raw = window.localStorage.getItem(u.storageKey); } catch (e) { anyBlocked = true; return {state: "blocked"}; }
    if (raw === null) return {state: "none"};
    var o; try { o = JSON.parse(raw); } catch (e) { return {state: "malformed"}; }
    if (!o || o.v !== 1 || !o.entries || typeof o.entries !== "object" || Array.isArray(o.entries)) return {state: "malformed"};
    var n = 0;
    u.ids.forEach(function (id) { if (Object.prototype.hasOwnProperty.call(o.entries, id) && typeof o.entries[id] === "string" && o.entries[id].trim() !== "") n++; });
    return {state: "ok", filled: n, checked: o.checked === true};
  }
  list.forEach(function (u) {
    var r = read(u), card = el("div", {"class":"sc-row"}), top = el("div", {"class":"sc-top"});
    top.appendChild(el("span", {"class":"sc-lab"}, u.unit + ": " + u.title)); card.appendChild(top);
    var msg;
    if (r.state === "ok") msg = "بنود مكتوبة: " + r.filled + " من " + u.ids.length + ". " + (r.checked ? "جرى تشغيل «تحقق من كل البنود» مرة واحدة على الأقل." : "لم يجرِ التحقق من كل البنود بعد.");
    else if (r.state === "none") msg = "لا إجابات محفوظة في هذا المتصفح لهذه الصفحة.";
    else if (r.state === "malformed") msg = "المحفوظ لهذه الصفحة في هذا المتصفح تالف أو من صيغة غير معروفة، فلا يمكن عدّه.";
    else msg = "منع المتصفح الوصول إلى التخزين، فلا يمكن قراءة ما كُتب.";
    card.appendChild(el("p", {"class":"pg-msg"}, msg));
    card.appendChild(el("a", {href:u.page}, "فتح صفحة التدريب")); root.appendChild(card);
  });
  if (anyBlocked) root.appendChild(el("p", {"class":"sc-note"}, "التخزين في هذا المتصفح غير متاح (وضع خاص أو تخزين معطل)، فلا يمكن عرض ما كُتب."));
  /* Archive-only export: bundles the learner's currently stored answers exactly as saved. No import, no restore, no network, no writes to storage. */
  function exportRecord() {
    var pages = list.map(function (u) {
      var rec = {unit: u.unit, page: u.page, title: u.title, storageKey: u.storageKey, fields: u.ids.slice()}, raw;
      try { raw = window.localStorage.getItem(u.storageKey); } catch (e) { rec.state = "blocked"; return rec; }
      if (raw === null) { rec.state = "none"; return rec; }
      var o; try { o = JSON.parse(raw); } catch (e) { rec.state = "malformed"; return rec; }
      if (!o || o.v !== 1 || !o.entries || typeof o.entries !== "object" || Array.isArray(o.entries)) { rec.state = "malformed"; return rec; }
      rec.state = "ok";
      var entries = {}, n = 0;
      u.ids.forEach(function (id) {
        if (Object.prototype.hasOwnProperty.call(o.entries, id) && typeof o.entries[id] === "string") {
          entries[id] = o.entries[id];
          if (o.entries[id].trim() !== "") n++;
        }
      });
      rec.written = n; rec.entries = entries;
      return rec;
    });
    var data = {kind: "training record", v: 1, note: "أرشيف إجابات التدريب الحالية المحفوظة في هذا المتصفح فقط. لا يستورده الموقع ولا يستعيد منه شيئا.", pages: pages};
    var blob = new Blob([JSON.stringify(data, null, 2)], {type: "application/json"}), a = el("a", {href: URL.createObjectURL(blob), download: "sea-training-record.json"});
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
  var bar = el("div", {"class":"sc-bar"});
  var btn = el("button", {type: "button", id: "pg-export"}, "تصدير سجل التدريب (ملف JSON)");
  btn.addEventListener("click", exportRecord);
  bar.appendChild(btn); root.appendChild(bar);
  root.appendChild(el("p", {"class":"sc-note"}, "ينزّل الملف إجاباتك الحالية كما هي محفوظة في هذا المتصفح. هو أرشيف للاحتفاظ فقط: لا يستورده الموقع ولا يستعيد منه شيئا، ولا يغيّر المحفوظ."));
})();
