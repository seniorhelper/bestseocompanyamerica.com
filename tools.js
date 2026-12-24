/* The proof checker and the call score sheet. Everything stays in the page. */
(function () {
  "use strict";
  function el(t, c, x) { var e = document.createElement(t); if (c) { e.className = c; } if (x) { e.textContent = x; } return e; }
  function copy(text, btn) {
    var was = btn.textContent; function done(ok) { btn.textContent = ok ? "Copied" : "Select the text to copy it"; setTimeout(function () { btn.textContent = was; }, 2200); }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); } else { done(false); }
  }
  document.querySelectorAll("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { copy(document.getElementById(b.getAttribute("data-copy")).textContent.trim(), b); }); });

  function choices(name, legend, hint, opts, onpick) {
    var f = el("fieldset", "check"), l = el("legend", "", legend), row = el("div", "opts"); f.appendChild(l);
    if (hint) { var p = el("p", "how"); Array.prototype.slice.call(hint.childNodes).forEach(function (n) { p.appendChild(n.cloneNode(true)); }); f.appendChild(p); }
    opts.forEach(function (o, i) {
      var id = name + "-" + i, r = el("input"), lab = el("label", "opt v" + o[1], o[0]); r.type = "radio"; r.name = name; r.id = id; r.value = o[1]; lab.htmlFor = id;
      r.addEventListener("change", function () { onpick(o[1]); }); row.appendChild(r); row.appendChild(lab);
    });
    f.appendChild(row); return f;
  }

  var pc = document.querySelector("[data-tool=proof]");
  if (pc) {
    var items = Array.prototype.slice.call(pc.querySelectorAll(".claim")), state = {}, pick = el("div", "pick"), panel = el("div", "panel"); pick.setAttribute("role", "group"); pick.setAttribute("aria-label", "Claims you can check");
    panel.tabIndex = -1;
    items.forEach(function (d) {
      var k = d.getAttribute("data-claim"), b = el("button", "", d.querySelector("summary").textContent); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.setAttribute("data-k", k);
      b.addEventListener("click", function () { show(k, true); }); pick.appendChild(b); d.hidden = true;
    });
    pc.insertBefore(panel, pc.firstChild); pc.insertBefore(pick, pc.firstChild);
    var show = function (k, move) {
      var d = items.filter(function (i) { return i.getAttribute("data-claim") === k; })[0]; if (!d) { return; }
      pick.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-k") === k ? "true" : "false"); });
      var claim = d.querySelector("summary").textContent, qs = Array.prototype.slice.call(d.querySelectorAll("li")), s = state[k] = state[k] || [];
      panel.textContent = ""; panel.appendChild(el("h3", "said", claim));
      if (k === "traffic") { panel.appendChild(growth()); }
      qs.forEach(function (li, i) {
        var f = choices("c-" + k + i, (i + 1) + ". " + li.querySelector("b").textContent, li.querySelector("span"), [["It held up", 2], ["Not sure", 1], ["It did not", 0]], function (v) { s[i] = v; verdict(); });
        if (s[i] !== undefined) { f.querySelector("input[value='" + s[i] + "']").checked = true; } panel.appendChild(f);
      });
      var out = el("div", "verdict"); out.setAttribute("aria-live", "polite"); panel.appendChild(out);
      function verdict() {
        var done = qs.filter(function (_, i) { return s[i] !== undefined; }).length; out.textContent = ""; out.className = "verdict";
        if (done < qs.length) { out.appendChild(el("p", "left", done ? (qs.length - done) + " to go." : "Answer each check to get a verdict.")); return; }
        var no = s.filter(function (v) { return v === 0; }).length, may = s.filter(function (v) { return v === 1; }).length;
        var v = no ? ["NOT PROVED", "At least one check failed. That does not make them dishonest. It does mean this claim should not decide who you hire."] : may ? ["PROVE IT", "Nothing failed, but something is still open. Send the message below and judge the reply."] : ["HOLDS UP", "This claim passed every check. It shows they did this once, for someone else. Now ask how your case is different."];
        out.classList.add(no ? "bad" : may ? "open" : "good"); out.appendChild(el("p", "stampd", v[0])); out.appendChild(el("p", "", v[1]));
        var open = qs.filter(function (_, i) { return s[i] !== 2; }).map(function (li) { return "- " + li.querySelector("b").textContent; });
        var msg = open.length ? "Hi, thanks for the information. I am checking a few points before I decide. You mentioned: " + claim + ". Could you help me with these?\n" + open.join("\n") + "\nLinks, dates or a client I can call would be ideal. Thank you." : "";
        var acts = el("div", "acts");
        if (msg) { var pre = el("p", "msgbox", msg); out.appendChild(pre); var cb = el("button", "btn", "Copy the message"); cb.type = "button"; cb.addEventListener("click", function () { copy(msg, cb); }); acts.appendChild(cb); }
        var so = el("button", "btn line", "Ask us for a second opinion"); so.type = "button"; so.addEventListener("click", function () {
          var sheet = "Claim I checked: " + claim + "\nResult: " + v[0] + "\n" + qs.map(function (li, i) { return li.querySelector("b").textContent + " " + ["Did not hold up", "Not sure", "Held up"][s[i]]; }).join("\n") + "\n\nWhat else they offered: ";
          try { sessionStorage.setItem("proof-sheet", sheet); } catch (e) { /* private mode */ } location.href = "/#review"; }); acts.appendChild(so); out.appendChild(acts);
      }
      verdict(); if (move) { panel.focus({ preventScroll: true }); panel.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
    };
    var growth = function () {
      var g = el("div", "growth"), a = el("label", "", "Visits a month before"), i = el("input"), b = el("label", "", "Claimed growth, %"), j = el("input"), o = el("p", "res"); i.type = j.type = "number"; i.min = 0; j.min = 0; i.id = "g1"; j.id = "g2"; a.htmlFor = "g1"; b.htmlFor = "g2"; i.value = 40; j.value = 300; i.inputMode = j.inputMode = "numeric"; o.setAttribute("aria-live", "polite");
      function calc() { var x = Math.max(0, +i.value || 0), p = Math.max(0, +j.value || 0), n = Math.round(x * p / 100); o.textContent = "Up " + p.toLocaleString("en-US") + "% from " + x.toLocaleString("en-US") + " is " + (x + n).toLocaleString("en-US") + " visits a month. That is " + (n / 30 < 10 ? (Math.round(n / 3) / 10) : Math.round(n / 30).toLocaleString("en-US")) + " more a day."; }
      i.addEventListener("input", calc); j.addEventListener("input", calc); var w1 = el("div"), w2 = el("div"); w1.appendChild(a); w1.appendChild(i); w2.appendChild(b); w2.appendChild(j); g.appendChild(w1); g.appendChild(w2); g.appendChild(o); calc(); return g;
    };
    var fromHash = function () { var h = /^#claim-(\w+)$/.exec(location.hash); show(h ? h[1] : "rank", !!h); };
    fromHash(); window.addEventListener("hashchange", function () { if (/^#claim-/.test(location.hash)) { fromHash(); } });
  }

  var ct = document.querySelector("[data-tool=call]");
  if (ct) {
    var lis = Array.prototype.slice.call(ct.children), sc = {}, bar = el("div", "total"), note = el("textarea"), nl = el("label", "", "Your notes"); note.id = "callnotes"; nl.htmlFor = "callnotes"; note.rows = 4;
    lis.forEach(function (li, i) {
      var b = li.querySelector("b"), f = choices("q" + i, b.textContent, li.querySelector("span"), [["Clear answer", 2], ["Vague", 1], ["Worrying", 0]], function (v) { sc[i] = v; sum(); });
      li.textContent = ""; li.appendChild(f);
    });
    var big = el("p", "stampd"), txt = el("p", ""), cp = el("button", "btn", "Copy my sheet"); cp.type = "button"; bar.setAttribute("aria-live", "polite"); bar.appendChild(big); bar.appendChild(txt);
    var box = el("div", "after"); box.appendChild(bar); box.appendChild(nl); box.appendChild(note); box.appendChild(cp); ct.parentNode.appendChild(box);
    var sum = function () {
      var k = Object.keys(sc), t = k.reduce(function (a, i) { return a + sc[i]; }, 0), stop = k.some(function (i) { return sc[i] === 0 && lis[i].hasAttribute("data-stop"); });
      big.textContent = t + " / 20"; txt.textContent = (k.length < 10 ? k.length + " of 10 answered. " : t >= 16 ? "A client who would do it again. " : t >= 10 ? "Mostly good, with gaps to ask about. " : "Get a second call before you sign. ") + (stop ? "Stop and look at this first: a worrying answer on logins or on being paid to talk outweighs the total." : "");
    };
    cp.addEventListener("click", function () { copy("Reference call: " + big.textContent + "\n" + lis.map(function (li, i) { return li.querySelector("legend").textContent + " " + (sc[i] === undefined ? "Not asked" : ["Worrying", "Vague", "Clear answer"][sc[i]]); }).join("\n") + "\nNotes: " + note.value, cp); });
    sum();
  }
})();
