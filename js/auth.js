/**
 * Sift – local authentication (localStorage only, no backend)
 * Keys: "users" (array), "currentUser" (session object without password)
 */
(function () {
  var USERS_KEY = "users";
  var SESSION_KEY = "currentUser";
  /** Reasonable client-side format check only (not real verification). */
  var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var MIN_PASSWORD = 6;

  function pathnameLower() {
    return (window.location.pathname || "").toLowerCase();
  }

  /** login.html / signup.html are public; all other HTML pages require a session. */
  function isPublicAuthPage() {
    var p = pathnameLower();
    return p.endsWith("login.html") || p.endsWith("signup.html");
  }

  function safeParse(json, fallback) {
    try {
      var v = JSON.parse(json);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function readUsers() {
    return safeParse(localStorage.getItem(USERS_KEY) || "[]", []);
  }

  function writeUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function normalizeEmail(email) {
    return String(email || "")
      .trim()
      .toLowerCase();
  }

  function getSession() {
    var raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    var obj = safeParse(raw, null);
    return obj && typeof obj === "object" ? obj : null;
  }

  function setSession(user) {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        username: user.username,
        email: user.email
      })
    );
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function validateEmailFormat(email) {
    return EMAIL_REGEX.test(String(email || "").trim());
  }

  function validatePasswordLength(password) {
    return String(password || "").length >= MIN_PASSWORD;
  }

  function findUserByEmail(emailNorm) {
    var users = readUsers();
    for (var i = 0; i < users.length; i++) {
      if (normalizeEmail(users[i].email) === emailNorm) return users[i];
    }
    return null;
  }

  function emailAlreadyRegistered(emailNorm) {
    return findUserByEmail(emailNorm) !== null;
  }

  // --- Route guards (run immediately on parse) ---
  if (isPublicAuthPage()) {
    if (getSession()) {
      window.location.replace("index.html");
      return;
    }
  } else {
    if (!getSession()) {
      window.location.replace("login.html");
      return;
    }
  }

  function showFormMessage(el, type, text) {
    if (!el) return;
    el.textContent = text || "";
    el.hidden = !text;
    el.classList.remove("form-msg--error", "form-msg--success");
    if (type === "error") el.classList.add("form-msg--error");
    if (type === "success") el.classList.add("form-msg--success");
  }

  function initLogout() {
    var btn = document.getElementById("btnLogout");
    if (!btn) return;
    btn.addEventListener("click", function () {
      window.SiftAuth.logout();
    });
  }

  function initHeaderUser() {
    var el = document.getElementById("headerUser");
    if (!el || isPublicAuthPage()) return;
    var s = getSession();
    if (!s) return;
    el.textContent = s.username || s.email || "";
    el.hidden = false;
  }

  function initSignupForm() {
    var form = document.getElementById("formSignup");
    if (!form) return;

    var msg = document.getElementById("signupMessage");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var username = document.getElementById("signupUsername").value.trim();
      var email = document.getElementById("signupEmail").value.trim();
      var password = document.getElementById("signupPassword").value;

      if (!username) {
        showFormMessage(msg, "error", "Please enter a username.");
        return;
      }
      if (!validateEmailFormat(email)) {
        showFormMessage(msg, "error", "Please enter a valid email address.");
        return;
      }
      if (!validatePasswordLength(password)) {
        showFormMessage(msg, "error", "Password must be at least " + MIN_PASSWORD + " characters.");
        return;
      }

      var emailNorm = normalizeEmail(email);
      if (emailAlreadyRegistered(emailNorm)) {
        showFormMessage(msg, "error", "An account with this email already exists.");
        return;
      }

      var users = readUsers();
      users.push({
        username: username,
        email: email,
        password: password
      });
      writeUsers(users);

      showFormMessage(msg, "success", "Account created. Redirecting to sign in…");
      window.setTimeout(function () {
        window.location.href = "login.html";
      }, 1100);
    });
  }

  function initLoginForm() {
    var form = document.getElementById("formLogin");
    if (!form) return;

    var msg = document.getElementById("loginMessage");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = document.getElementById("loginEmail").value.trim();
      var password = document.getElementById("loginPassword").value;

      if (!validateEmailFormat(email)) {
        showFormMessage(msg, "error", "Please enter a valid email address.");
        return;
      }

      var user = findUserByEmail(normalizeEmail(email));
      if (!user || user.password !== password) {
        showFormMessage(msg, "error", "Invalid email or password.");
        return;
      }

      setSession({ username: user.username, email: user.email });
      showFormMessage(msg, "success", "Welcome back. Redirecting…");
      window.setTimeout(function () {
        window.location.href = "index.html";
      }, 500);
    });
  }

  window.SiftAuth = {
    getSession: getSession,
    logout: function () {
      clearSession();
      window.location.href = "login.html";
    },
    validateEmailFormat: validateEmailFormat,
    validatePasswordLength: validatePasswordLength
  };

  function boot() {
    initLogout();
    initHeaderUser();
    initSignupForm();
    initLoginForm();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
