/* Practice self-check helper. Compares what the learner typed with the stored key value at the key's stated number of decimals.
   Default is exact equality at those decimals. A field may carry an explicit tolerance string (e.g. "0.001") only when the unit's
   own answer key states one; then a difference not exceeding that tolerance also matches. Not a grade, not a certificate.
   Runs in the browser only; nothing is sent anywhere. */
(function (root) {
  "use strict";
  var AR = {"\u0660":"0","\u0661":"1","\u0662":"2","\u0663":"3","\u0664":"4","\u0665":"5","\u0666":"6","\u0667":"7","\u0668":"8","\u0669":"9",
            "\u06F0":"0","\u06F1":"1","\u06F2":"2","\u06F3":"3","\u06F4":"4","\u06F5":"5","\u06F6":"6","\u06F7":"7","\u06F8":"8","\u06F9":"9"};
  var MAXLEN = 25;
  /* parse: returns {ok:true, text:"12.345"} (plain ASCII decimal string) or {ok:false, code, msg}. */
  function parse(raw) {
    if (raw === null || raw === undefined) return {ok:false, code:"empty", msg:"لم تُدخل قيمة"};
    var s = String(raw).replace(/[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF]/g, "").replace(/^[\s\u00A0]+|[\s\u00A0]+$/g, "");
    if (s === "") return {ok:false, code:"empty", msg:"لم تُدخل قيمة"};
    if (s.length > MAXLEN) return {ok:false, code:"long", msg:"الرقم أطول من اللازم"};
    s = s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) { return AR[c]; });
    if (/^[-\u2212\u2013\u2014]/.test(s)) return {ok:false, code:"negative", msg:"القيمة المطلوبة موجبة، لا تكتب إشارة سالبة"};
    if (/[\s\u00A0\u066C]/.test(s)) return {ok:false, code:"space", msg:"اكتب الرقم بلا مسافات ولا فواصل آلاف"};
    var seps = s.match(/[.,\u066B]/g) || [];
    if (seps.length > 1) return {ok:false, code:"sep", msg:"فاصل عشري واحد فقط، وبلا فواصل آلاف"};
    s = s.replace(/[,\u066B]/, ".");
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(s)) return {ok:false, code:"format", msg:"اكتب رقما عاديا فقط (أرقام وفاصل عشري)، بلا حروف ولا أسس"};
    if (s.charAt(0) === ".") s = "0" + s;
    return {ok:true, text:s};
  }
  /* round a plain non-negative decimal string to n decimals, half up (half away from zero for positives). Pure string arithmetic. */
  function roundTo(text, n) {
    var parts = text.split("."), ip = parts[0], fp = parts[1] || "";
    if (fp.length <= n) { while (fp.length < n) fp += "0"; return n ? ip.replace(/^0+(?=\d)/, "") + "." + fp : ip.replace(/^0+(?=\d)/, ""); }
    var up = fp.charAt(n) >= "5", digits = (ip + fp.slice(0, n)).split("");
    if (up) { var i = digits.length - 1; while (i >= 0) { if (digits[i] === "9") { digits[i] = "0"; i--; } else { digits[i] = String(+digits[i] + 1); break; } } if (i < 0) digits.unshift("1"); }
    var all = digits.join(""), cut = all.length - n, I = all.slice(0, cut).replace(/^0+(?=\d)/, "") || "0", F = all.slice(cut);
    return n ? I + "." + F : I;
  }
  function places(n) { return n === 0 ? "بلا منازل عشرية" : n === 1 ? "منزلة عشرية واحدة" : n === 2 ? "منزلتين عشريتين" : n + " منازل عشرية"; }
  function norm(text) { var p = text.split("."); var ip = p[0].replace(/^0+(?=\d)/, ""); return p[1] !== undefined ? ip + "." + p[1] : ip; }
  /* scale a plain non-negative decimal string (at most `dec` decimals) to an integer string of units of 10^-dec */
  function scaleInt(text, dec) {
    var p = text.split("."), fp = p[1] || "";
    while (fp.length < dec) fp += "0";
    var s = (p[0] + fp).replace(/^0+(?=\d)/, "");
    return s === "" ? "0" : s;
  }
  /* compare two non-negative integer strings: -1, 0, 1 */
  function cmpInt(a, b) {
    a = a.replace(/^0+(?=\d)/, ""); b = b.replace(/^0+(?=\d)/, "");
    if (a.length !== b.length) return a.length < b.length ? -1 : 1;
    return a < b ? -1 : a > b ? 1 : 0;
  }
  /* |a - b| on non-negative integer strings, pure string arithmetic */
  function subInt(a, b) {
    if (cmpInt(a, b) < 0) { var t = a; a = b; b = t; }
    var i = a.length - 1, j = b.length - 1, borrow = 0, out = "";
    while (i >= 0) {
      var d = (+a.charAt(i)) - borrow - (j >= 0 ? +b.charAt(j) : 0);
      if (d < 0) { d += 10; borrow = 1; } else borrow = 0;
      out = String(d) + out; i--; j--;
    }
    return out.replace(/^0+(?=\d)/, "") || "0";
  }
  /* check one field whose key carries an explicit tolerance. key: string with exactly `dec` decimals; tol: plain decimal string,
     e.g. "0.001", stated by the unit's own answer key. The criterion is on the VALUE: the typed number matches when its
     difference from the key does not exceed tol. No rounding is applied first — a value beyond the band must not pass even if it
     would round to the key at the displayed decimals. Returns {status, msg} like check. */
  function checkTol(raw, key, dec, tol) {
    var p = parse(raw);
    if (!p.ok) return {status: p.code === "empty" ? "empty" : "invalid", msg: p.msg};
    var learnerDec = (p.text.split(".")[1] || "").length;
    var tolDec = (tol.split(".")[1] || "").length;
    var S = Math.max(dec, tolDec, learnerDec);
    var d = subInt(scaleInt(p.text, S), scaleInt(norm(key), S));
    if (d === "0") return {status:"match", msg: "مطابق عند " + places(dec)};
    if (cmpInt(d, scaleInt(tol, S)) <= 0) return {status:"match", msg:"مطابق ضمن تسامح ±" + tol + " عند " + places(dec)};
    if (learnerDec < dec && roundTo(key, learnerDec) === norm(p.text)) return {status:"rounded_hint", msg:"رقمك يبدو مقرَّبا إلى " + places(learnerDec) + ". لم يُحتسب مطابقا. أعد كتابته بـ " + places(dec) + " من حسابك غير المقرَّب"};
    return {status:"differs", msg:"لا يطابق ضمن تسامح ±" + tol + " عند " + places(dec) + ". راجع خطوات الوحدة وقواعدها"};
  }
  /* exact opt-in for count fields whose key requires an exact count: numeric equality only — no rounding, no tolerance,
     so a fraction that would round to the count (24.4 toward 24) does not match. */
  function checkExact(raw, key) {
    var p = parse(raw);
    if (!p.ok) return {status: p.code === "empty" ? "empty" : "invalid", msg: p.msg};
    var S = Math.max((p.text.split(".")[1] || "").length, (key.split(".")[1] || "").length);
    var d = subInt(scaleInt(p.text, S), scaleInt(norm(key), S));
    if (d === "0") return {status:"match", msg:"مطابق تماما"};
    return {status:"differs", msg:"لا يطابق؛ هذا البند عدّ يُطابَق تماما بلا تسامح ولا تقريب"};
  }
  /* check one field. key: string with exactly `dec` decimals. Returns {status, msg}. status: empty|invalid|match|rounded_hint|differs.
     Opt-in: when tol is passed (a tolerance string stated by the unit's answer key), the tolerance rule of checkTol applies;
     when exact is passed and true (a count the key requires exactly), checkExact applies;
     without either the comparison stays exact equality at the key's decimals. */
  function check(raw, key, dec, tol, exact) {
    if (exact) return checkExact(raw, key);
    if (tol !== undefined) return checkTol(raw, key, dec, tol);
    var p = parse(raw);
    if (!p.ok) return {status: p.code === "empty" ? "empty" : "invalid", msg: p.msg};
    var learnerDec = (p.text.split(".")[1] || "").length;
    var cmp = roundTo(p.text, dec);
    if (cmp === norm(key)) return {status:"match", msg: learnerDec > dec ? "مطابق بعد تقريب رقمك إلى " + places(dec) + " عند المقارنة" : "مطابق عند " + places(dec)};
    if (learnerDec < dec && roundTo(key, learnerDec) === norm(p.text)) return {status:"rounded_hint", msg:"رقمك يبدو مقرَّبا إلى " + places(learnerDec) + ". لم يُحتسب مطابقا. أعد كتابته بـ " + places(dec) + " من حسابك غير المقرَّب"};
    return {status:"differs", msg:"لا يطابق عند " + places(dec) + ". راجع خطوات الوحدة وقواعدها"};
  }
  var api = {parse: parse, roundTo: roundTo, check: check, checkTol: checkTol, checkExact: checkExact, scaleInt: scaleInt, cmpInt: cmpInt, subInt: subInt, places: places, MAXLEN: MAXLEN};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SelfCheck = api;
})(typeof window !== "undefined" ? window : this);

