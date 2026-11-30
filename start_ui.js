/* Entry guide "من أين أبدأ؟". The learner declares what he has tried before; the page suggests a path step
   from his own answers. Not a test and not a diagnosis: nothing is compared to a key, nothing is scored, no
   skill states. Answers stay in this browser's localStorage only (key sea-start-v1); erase removes them.
   No network: this file must never fetch, beacon, or open a connection. */
(function () {
  "use strict";
  var KEY = "sea-start-v1", cfgEl = document.getElementById("st-config"), root = document.getElementById("st-root");
  if (!cfgEl || !root) return;
  var QS = JSON.parse(cfgEl.textContent);
  var OPTS = [["0", "لم أجرب هذا من قبل"], ["1", "جربته بمساعدة أو منذ زمن طويل"], ["2", "أفعله وحدي الآن"]];
  function el(t, a, x) { var e = document.createElement(t); for (var k in (a || {})) e.setAttribute(k, a[k]); if (x !== undefined) e.textContent = x; return e; }
  var storeOk = true, answers = {};
  var result = el("div", {"class": "sc-sum", id: "st-result"});
  function note(msg) { var p = root.querySelector(".st-note"); if (p) p.textContent = msg; }
  function load() {
    var raw;
    try { raw = window.localStorage.getItem(KEY); } catch (e) { storeOk = false; return; }
    if (raw === null) return;
    try {
      var o = JSON.parse(raw);
      if (o && o.v === 1 && o.answers && typeof o.answers === "object" && !Array.isArray(o.answers)) {
        QS.forEach(function (q) {
          var v = o.answers[q.id];
          if (v === "0" || v === "1" || v === "2") answers[q.id] = v;
        });
      }
    } catch (e) { /* malformed stored record: ignore it */ }
  }
  function save() {
    if (!storeOk) return;
    try { window.localStorage.setItem(KEY, JSON.stringify({v: 1, answers: answers})); }
    catch (e) { storeOk = false; note("تعذر الحفظ في هذا المتصفح: التخزين غير متاح، فلن تبقى إجاباتك بعد إغلاق الصفحة."); }
  }
  function firstWith(v) { for (var i = 0; i < QS.length; i++) if (answers[QS[i].id] === v) return QS[i]; return null; }
  function suggest() {
    var missing = 0;
    QS.forEach(function (q) { if (!Object.prototype.hasOwnProperty.call(answers, q.id)) missing++; });
    if (missing > 0) return {missing: missing};
    var q = firstWith("0");
    if (q) return {kind: "never", q: q};
    q = firstWith("1");
    if (q) return {kind: "some", q: q};
    return {kind: "all"};
  }
  function show() {
    result.textContent = ""; result.style.display = "block";
    var s = suggest(), p;
    if (s.missing !== undefined) {
      result.appendChild(el("p", {}, "أجب عن كل البنود أولا؛ بقيت " + s.missing + " بلا اختيار."));
      return;
    }
    if (s.kind === "all") {
      result.appendChild(el("p", {}, "قلت إنك تفعل كل البنود وحدك الآن. الخطوتان 15 و16 (CAP1 وEX1) هما آخر الحزم المجمّعة في مسار الكميات حتى الآن، وبعدهما خطوات 17 إلى 24 في التشطيب والتسعير والمعالجة وما بعدها. لا يوجد بعد تقييم مستقل يثبت الإتقان، ولا درجات في هذا الموقع."));
      p = el("p", {});
      p.appendChild(el("a", {href: "module-cap1.html"}, "الحزمة CAP1"));
      p.appendChild(document.createTextNode(" · "));
      p.appendChild(el("a", {href: "module-ex1.html"}, "الحزمة EX1"));
      p.appendChild(document.createTextNode(" · "));
      p.appendChild(el("a", {href: "learner-path.html"}, "المسار كاملا"));
      result.appendChild(p);
    } else {
      var q = s.q;
      if (s.kind === "never") result.appendChild(el("p", {}, "بناءً على ما اخترته أنت (وليس اختبارا): نقترح أن تبدأ من الخطوة " + q.step + " في مسار المتعلم."));
      else result.appendChild(el("p", {}, "لم تختر «لم أجرب هذا من قبل» لأي بند. نقترح مراجعة سريعة بدءا من الخطوة " + q.step + " (أول بند اخترت فيه «جربته بمساعدة أو منذ زمن طويل»)، ثم المتابعة من حيث تنتهي المراجعة."));
      p = el("p", {});
      p.appendChild(el("a", {href: q.target + ".html"}, "افتح: " + q.targetText));
      p.appendChild(document.createTextNode(" · "));
      p.appendChild(el("a", {href: "learner-path.html"}, "المسار كاملا"));
      result.appendChild(p);
    }
    result.appendChild(el("p", {"class": "sc-note"}, "هذا ترشيح مبني على تصريحك أنت، وليس قياسا لمستوى ولا حكم إتقان."));
  }
  QS.forEach(function (q) {
    var row = el("div", {"class": "sc-row"}), top = el("div", {"class": "sc-top"});
    top.appendChild(el("span", {"class": "sc-lab"}, q.text));
    row.appendChild(top);
    var box = el("div", {"class": "st-opts"});
    OPTS.forEach(function (o) {
      var lab = el("label", {"class": "st-opt"});
      var inp = el("input", {type: "radio", name: "st-" + q.id, value: o[0], id: "st-" + q.id + "-" + o[0]});
      inp.addEventListener("change", function () { answers[q.id] = o[0]; save(); });
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(" " + o[1]));
      box.appendChild(lab);
    });
    row.appendChild(box);
    root.appendChild(row);
  });
  result.style.display = "none";
  root.appendChild(result);
  var bar = el("div", {"class": "sc-bar"});
  var go = el("button", {type: "button", id: "st-go"}, "أظهر الترشيح");
  go.addEventListener("click", show);
  var clear = el("button", {type: "button", id: "st-clear"}, "امسح إجاباتي");
  clear.addEventListener("click", function () {
    if (!window.confirm("يمسح هذا إجاباتك المحفوظة في هذه الصفحة من هذا المتصفح، ولا رجوع عنه. متابعة؟")) return;
    answers = {};
    try { window.localStorage.removeItem(KEY); } catch (e) { /* nothing to remove */ }
    root.querySelectorAll("input[type=radio]").forEach(function (i) { i.checked = false; });
    result.style.display = "none"; result.textContent = "";
  });
  bar.appendChild(go); bar.appendChild(clear);
  root.appendChild(bar);
  root.appendChild(el("p", {"class": "sc-note st-note"}, ""));
  load();
  if (!storeOk) note("تعذر الحفظ في هذا المتصفح: التخزين غير متاح، فلن تبقى إجاباتك بعد إغلاق الصفحة.");
  QS.forEach(function (q) {
    if (Object.prototype.hasOwnProperty.call(answers, q.id)) {
      var inp = document.getElementById("st-" + q.id + "-" + answers[q.id]);
      if (inp) inp.checked = true;
    }
  });
  if (suggest().missing === undefined) show();
})();
