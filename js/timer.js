/**
 * Pomodoro timer – 25:00 default, 1s ticks, pause/reset, soft chime
 */
(function () {
  var DEFAULT_SEC = 25 * 60;
  var remaining = DEFAULT_SEC;
  var total = DEFAULT_SEC;
  var intervalId = null;
  var running = false;

  var display = document.getElementById("timerDisplay");
  var statusEl = document.getElementById("timerStatus");
  var ring = document.getElementById("ringProgress");
  var btnStart = document.getElementById("btnStart");
  var btnPause = document.getElementById("btnPause");
  var btnReset = document.getElementById("btnReset");

  var circumference = 2 * Math.PI * 54;

  if (ring) {
    ring.style.strokeDasharray = String(circumference);
  }

  function fmt(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function updateRing() {
    if (!ring) return;
    var p = total <= 0 ? 0 : remaining / total;
    var offset = circumference * (1 - p);
    ring.style.strokeDashoffset = String(offset);
  }

  function render() {
    if (display) display.textContent = fmt(remaining);
    updateRing();
  }

  function beep() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 880;
      g.gain.value = 0.0001;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      var now = ctx.currentTime;
      g.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      o.stop(now + 0.36);
    } catch (e) {
      /* optional sound */
    }
  }

  function clearTimer() {
    if (intervalId) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  function onComplete() {
    clearTimer();
    running = false;
    remaining = 0;
    render();
    setStatus("Session complete");
    if (btnStart) btnStart.disabled = false;
    if (btnPause) btnPause.disabled = true;
    beep();
  }

  function tick() {
    if (remaining <= 0) {
      onComplete();
      return;
    }
    remaining -= 1;
    render();
    if (remaining <= 0) {
      onComplete();
    }
  }

  function start() {
    if (running) return;
    if (remaining <= 0) {
      remaining = total;
    }
    running = true;
    setStatus("Focusing…");
    if (btnStart) btnStart.disabled = true;
    if (btnPause) btnPause.disabled = false;
    clearTimer();
    intervalId = window.setInterval(tick, 1000);
  }

  function pause() {
    if (!running) return;
    running = false;
    clearTimer();
    setStatus("Paused");
    if (btnStart) btnStart.disabled = false;
    if (btnPause) btnPause.disabled = true;
  }

  function reset() {
    running = false;
    clearTimer();
    remaining = DEFAULT_SEC;
    total = DEFAULT_SEC;
    render();
    setStatus("Ready");
    if (btnStart) btnStart.disabled = false;
    if (btnPause) btnPause.disabled = true;
  }

  if (btnStart) btnStart.addEventListener("click", start);
  if (btnPause) btnPause.addEventListener("click", pause);
  if (btnReset) btnReset.addEventListener("click", reset);

  render();
})();
