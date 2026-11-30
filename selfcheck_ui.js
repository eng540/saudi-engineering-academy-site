/* Page glue for the practice self-check. Reads its field list from <script type="application/json" id="sc-config">.
   Stores typed answers only in this browser (localStorage). No network, no account, no identity. */
(function () {
  "use strict";
  var S = window.SelfCheck, cfgEl = document.getElementById("sc-config"), root = document.getElementById("sc-root");
  if (!S || !cfgEl || !root) return;
  var cfg = JSON.parse(cfgEl.textContent), fields = [], inputs = {}, outs = {}, store = null, saveOk = true;
  function el(tag, attrs, text) { var e = document.createElement(tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; }
  function fresh() { return {v:1, entries:{}, checked:false}; }
  /* Blocked storage (getItem throws) is told apart from stored text that is not a usable record: only the first stops saving. */
  function load() {
    var r; try { r = window.localStorage.getItem(cfg.storageKey); } catch (e) { saveOk = false; return fresh(); }
    if (r === null) return fresh();
    var o; try { o = JSON.parse(r); } catch (e) { return fresh(); }
    return o && o.v === 1 && o.entries && typeof o.entries === "object" && !Array.isArray(o.entries) ? o : fresh();
  }
  function save() { try { window.localStorage.setItem(cfg.storageKey, JSON.stringify(store)); } catch (e) { saveOk = false; } showSave(); }
  var saveNote = el("p", {"class":"sc-note", "aria-live":"polite"}), sum = el("p", {"class":"sc-sum", "aria-live":"polite"});
  function showSave() { saveNote.textContent = saveOk ? "إجاباتك تُحفظ في هذا المتصفح فقط، ولا تُرسل إلى أي جهة." : "تعذر الحفظ في هذا المتصفح (التخزين غير متاح: وضع خاص أو تخزين معطل أو ممتلئ). التحقق يعمل لكن إجاباتك لن تُحفظ."; }
  function checkOne(f) {
    var v = inputs[f.id].value, r = S.check(v, f.key, f.dec, f.tol, f.exact), o = outs[f.id];
    o.textContent = (r.status === "invalid" ? "غير صالح: " : "") + r.msg;
    o.setAttribute("data-status", r.status); return r.status;
  }
  function checkAll() {
    var c = {match:0, differs:0, rounded_hint:0, invalid:0, empty:0};
    fields.forEach(function (f) { c[checkOne(f)]++; });
    sum.textContent = "عدد البنود المطابقة: " + c.match + " من " + fields.length + ". غير مطابقة: " + c.differs + ". مقرَّبة تحتاج إعادة كتابة: " + c.rounded_hint + ". غير صالحة: " + c.invalid + ". لم تُدخل: " + c.empty + ". هذا عدّ للتدريب وليس درجة ولا نجاحا ولا إثبات كفاءة.";
    store.checked = true; save();
  }
  function clearAll() {
    if (!window.confirm("سيُمسح كل ما كتبته وما حُفظ في هذا المتصفح لهذه الصفحة. متابعة؟")) return;
    fields.forEach(function (f) { inputs[f.id].value = ""; outs[f.id].textContent = ""; outs[f.id].removeAttribute("data-status"); });
    store = {v:1, entries:{}, checked:false}; sum.textContent = ""; try { window.localStorage.removeItem(cfg.storageKey); } catch (e) { saveOk = false; } showSave();
  }
  function exportJson() {
    var data = {unit: cfg.unit, kind: "practice self-check", note: "تدريب فقط، ولا يثبت كفاءة ولا يمنح شهادة", exported_at: new Date().toISOString(), entries: {}};
    fields.forEach(function (f) { data.entries[f.id] = {value: inputs[f.id].value, status: outs[f.id].getAttribute("data-status") || "not_checked"}; });
    var blob = new Blob([JSON.stringify(data, null, 2)], {type: "application/json"}), a = el("a", {href: URL.createObjectURL(blob), download: cfg.unit.toLowerCase() + "-selfcheck.json"});
    document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  store = load();
  cfg.groups.forEach(function (g) {
    root.appendChild(el("h2", {}, g.title));
    g.fields.forEach(function (f) {
      fields.push(f);
      var row = el("div", {"class":"sc-row"}), lab = el("label", {"for":"sc-" + f.id, "class":"sc-lab"}, f.label), unit = el("span", {"class":"sc-unit"}, f.unit + (f.exact ? " | عدّ يُطابَق تماما" : f.tol ? " | تسامح ±" + f.tol + " عند " + S.places(f.dec) : " | يُقارَن عند " + S.places(f.dec)));
      var inp = el("input", {id:"sc-" + f.id, type:"text", inputmode:"decimal", autocomplete:"off", dir:"ltr", maxlength:String(S.MAXLEN + 5), "aria-describedby":"sc-o-" + f.id});
      var out = el("div", {"class":"sc-out", id:"sc-o-" + f.id, "aria-live":"polite"});
      inputs[f.id] = inp; outs[f.id] = out;
      if (typeof store.entries[f.id] === "string") inp.value = store.entries[f.id];
      inp.addEventListener("input", function () { store.entries[f.id] = inp.value; save(); out.textContent = ""; out.removeAttribute("data-status"); });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); checkOne(f); } });
      var top = el("div", {"class":"sc-top"}); top.appendChild(lab); top.appendChild(unit);
      row.appendChild(top); row.appendChild(inp); row.appendChild(out); root.appendChild(row);
    });
  });
  var bar = el("div", {"class":"sc-bar"});
  [["تحقق من كل البنود", checkAll, "sc-go"], ["مسح الإجابات والتقدم", clearAll, "sc-clear"], ["تصدير إجاباتي (ملف JSON)", exportJson, "sc-export"]].forEach(function (b) {
    var btn = el("button", {type:"button", id:b[2]}, b[0]); btn.addEventListener("click", b[1]); bar.appendChild(btn);
  });
  root.appendChild(bar); root.appendChild(sum); root.appendChild(saveNote); showSave();
  if (store.checked) checkAll();
})();

