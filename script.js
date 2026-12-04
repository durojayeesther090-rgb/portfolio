(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------
     1. Hero name: variable-font weight and width follow the pointer
  --------------------------------------------------------- */
  var BASE_W = 520, MAX_W = 850;   // weight
  var BASE_D = 100, MAX_D = 125;   // width
  var RADIUS = 260;                // pointer reach in px

  var letters = [];
  var index = 0;

  document.querySelectorAll("[data-wave]").forEach(function (line) {
    var text = line.textContent;
    line.textContent = "";
    Array.prototype.forEach.call(text, function (character) {
      var span = document.createElement("span");
      span.className = "ch";
      span.textContent = character;
      span.setAttribute("aria-hidden", "true");
      span.style.setProperty("--i", index++);
      line.appendChild(span);
      letters.push({ el: span, w: BASE_W, d: BASE_D, tw: BASE_W, td: BASE_D });
    });
  });

  var hero = document.querySelector(".hero");
  var pointer = null;
  var running = false;

  function setTargets() {
    letters.forEach(function (l) {
      if (!pointer) { l.tw = BASE_W; l.td = BASE_D; return; }
      var r = l.el.getBoundingClientRect();
      var dx = pointer.x - (r.left + r.width / 2);
      var dy = pointer.y - (r.top + r.height / 2);
      var t = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / RADIUS);
      t = t * t * (3 - 2 * t);
      l.tw = BASE_W + (MAX_W - BASE_W) * t;
      l.td = BASE_D + (MAX_D - BASE_D) * t;
    });
  }

  function frame() {
    setTargets();
    var moving = false;
    letters.forEach(function (l) {
      l.w += (l.tw - l.w) * 0.18;
      l.d += (l.td - l.d) * 0.18;
      if (Math.abs(l.tw - l.w) > 0.4 || Math.abs(l.td - l.d) > 0.05) { moving = true; }
      l.el.style.fontVariationSettings = '"wght" ' + l.w.toFixed(1) + ', "wdth" ' + l.d.toFixed(1);
    });
    if (moving || pointer) {
      requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }

  function start() {
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  function heroInView() {
    var r = hero.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }

  if (!reduceMotion && letters.length && hero) {
    window.addEventListener("pointermove", function (e) {
      if (!heroInView()) { pointer = null; return; }
      pointer = { x: e.clientX, y: e.clientY };
      start();
    }, { passive: true });
    document.addEventListener("pointerleave", function () { pointer = null; start(); });
    window.addEventListener("pointerup", function (e) {
      if (e.pointerType === "touch") { pointer = null; start(); }
    });
    window.addEventListener("scroll", function () {
      if (pointer && !heroInView()) { pointer = null; start(); }
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     2. Project pipelines: stages run in order when scrolled into view
  --------------------------------------------------------- */
  var STATUS_TEXT = { queued: " queued", running: " in progress", success: " passed" };

  function setStage(stage, state) {
    stage.classList.remove("is-queued", "is-running", "is-success");
    stage.classList.add("is-" + state);
    var sr = stage.querySelector(".sr");
    if (sr) { sr.textContent = STATUS_TEXT[state]; }
  }

  function setBadge(badge, kind) {
    var labels = { running: "Running", progress: "In progress", success: "Complete" };
    badge.classList.remove("is-running", "is-progress", "is-success");
    badge.classList.add("is-" + kind);
    badge.textContent = labels[kind];
  }

  function initRun(run) {
    var stages = Array.prototype.slice.call(run.querySelectorAll(".stage"));
    var conns = Array.prototype.slice.call(run.querySelectorAll(".conn"));
    var badge = run.querySelector("[data-badge]");
    var log = run.querySelector("[data-log]");
    var replay = run.querySelector("[data-replay]");
    var finalKind = run.getAttribute("data-final"); // "success" or "progress"
    var token = 0;
    var timers = [];

    function name(stage) { return stage.querySelector(".stage-name").textContent; }
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }

    function lastRunningName() {
      for (var i = 0; i < stages.length; i++) {
        if (stages[i].getAttribute("data-final") === "running") { return name(stages[i]); }
      }
      return "";
    }

    function showFinal() {
      stages.forEach(function (s) { setStage(s, s.getAttribute("data-final")); });
      conns.forEach(function (c, i) {
        c.classList.toggle("is-filled", stages[i].getAttribute("data-final") === "success");
      });
      setBadge(badge, finalKind);
      log.textContent = finalKind === "success" ? "✓ All stages passed" : "› Running " + lastRunningName() + "…";
    }

    function play() {
      var mine = ++token;
      clearTimers();
      stages.forEach(function (s) { setStage(s, "queued"); });
      conns.forEach(function (c) { c.classList.remove("is-filled"); });
      setBadge(badge, "running");
      log.textContent = "› Queued";

      var i = 0;
      function step() {
        if (mine !== token) { return; }
        if (i >= stages.length) { return finish(); }
        var stage = stages[i];
        var end = stage.getAttribute("data-final");
        if (end === "queued") { return finish(); }
        setStage(stage, "running");
        log.textContent = "› Running " + name(stage) + "…";
        if (end === "running") { return later(finish, 600); }
        later(function () {
          if (mine !== token) { return; }
          setStage(stage, "success");
          if (conns[i]) { conns[i].classList.add("is-filled"); }
          log.textContent = "✓ " + name(stage);
          i++;
          later(step, 280);
        }, 650);
      }
      function finish() {
        if (mine !== token) { return; }
        setBadge(badge, finalKind);
        log.textContent = finalKind === "success" ? "✓ All stages passed" : "› Running " + lastRunningName() + "…";
      }
      later(step, 350);
    }

    if (reduceMotion || !("IntersectionObserver" in window)) {
      showFinal();
      if (reduceMotion && replay) { replay.hidden = true; }
      return;
    }

    // Start queued; run when the card is on screen
    stages.forEach(function (s) { setStage(s, "queued"); });
    conns.forEach(function (c) { c.classList.remove("is-filled"); });
    setBadge(badge, "running");
    log.textContent = "› Queued";

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          play();
        }
      });
    }, { threshold: 0.45 });
    observer.observe(run);

    if (replay) { replay.addEventListener("click", play); }
  }

  document.querySelectorAll(".run").forEach(initRun);

  /* ---------------------------------------------------------
     3. Contact form (Netlify Forms)
  --------------------------------------------------------- */
  var form = document.getElementById("contact-form");
  var statusEl = document.getElementById("form-status");
  var EMAIL = "durojayeesther090@gmail.com";

  function say(kind, html) {
    statusEl.className = "form-status " + (kind ? "is-" + kind : "");
    statusEl.innerHTML = html;
  }

  if (form && statusEl) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }

      var button = form.querySelector("button[type=submit]");
      var label = button.textContent;
      button.disabled = true;
      button.textContent = "Sending…";
      say("", "");

      var body = new URLSearchParams(new FormData(form)).toString();

      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body
      })
        .then(function (response) {
          if (!response.ok) { throw new Error("Status " + response.status); }
          form.reset();
          say("ok", "Thanks, your message was sent. I'll reply by email.");
        })
        .catch(function () {
          say("error", "The message didn't send. Please email me directly at <a href=\"mailto:" + EMAIL + "\">" + EMAIL + "</a>.");
        })
        .then(function () {
          button.disabled = false;
          button.textContent = label;
        });
    });
  }
})();
