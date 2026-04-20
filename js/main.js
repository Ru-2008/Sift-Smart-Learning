/**
 * Sift – shared UI + localStorage helpers
 * Exposes: window.SiftStorage
 */
(function () {
  var THEME_KEY = "sift_theme_v1";
  var SUMMARIES_KEY = "sift_summaries_v1";
  var FLASH_KEY = "sift_flashcards_v1";
  var STATS_KEY = "stats";

  function safeParse(json, fallback) {
    try {
      var v = JSON.parse(json);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function getSummaries() {
    return safeParse(localStorage.getItem(SUMMARIES_KEY) || "[]", []);
  }

  function setSummaries(items) {
    localStorage.setItem(SUMMARIES_KEY, JSON.stringify(items));
  }

  function getFlashcards() {
    return safeParse(localStorage.getItem(FLASH_KEY) || "[]", []);
  }

  function setFlashcards(items) {
    localStorage.setItem(FLASH_KEY, JSON.stringify(items));
  }

  function getStats() {
    var stats = safeParse(localStorage.getItem(STATS_KEY) || "null", null);
    if (!stats || typeof stats !== "object") {
      return { summaries: 0, flashcards: 0 };
    }
    return {
      summaries: Number(stats.summaries) || 0,
      flashcards: Number(stats.flashcards) || 0
    };
  }

  function setStats(stats) {
    localStorage.setItem(
      STATS_KEY,
      JSON.stringify({
        summaries: Number(stats.summaries) || 0,
        flashcards: Number(stats.flashcards) || 0
      })
    );
  }

  window.SiftStorage = {
    getSummaries: getSummaries,
    appendSummary: function (entry) {
      var items = getSummaries();
      items.unshift({
        id: uid(),
        title: entry.title || "Untitled",
        bullets: entry.bullets || [],
        createdAt: new Date().toISOString()
      });
      setSummaries(items);
    },
    deleteSummary: function (id) {
      var items = getSummaries().filter(function (n) {
        return n.id !== id;
      });
      setSummaries(items);
    },
    getFlashcards: getFlashcards,
    mergeFlashcards: function (newCards) {
      var existing = getFlashcards();
      var merged = existing.concat(
        (newCards || []).map(function (c) {
          return {
            id: c.id || uid(),
            front: c.front,
            back: c.back
          };
        })
      );
      setFlashcards(merged);
    },
    getStats: getStats,
    incrementStat: function (key, amount) {
      var stats = getStats();
      var step = Number(amount);
      if (!Number.isFinite(step)) step = 1;
      if (key === "summaries" || key === "flashcards") {
        stats[key] = Math.max(0, (Number(stats[key]) || 0) + step);
        setStats(stats);
      }
      return stats;
    },
    resetStats: function () {
      var empty = { summaries: 0, flashcards: 0 };
      setStats(empty);
      return empty;
    }
  };

  function applyTheme(mode) {
    var root = document.body;
    if (mode === "dark") root.classList.add("theme-dark");
    else root.classList.remove("theme-dark");
  }

  function initThemeToggle() {
    var stored = localStorage.getItem(THEME_KEY);
    if (stored === "dark" || stored === "light") {
      applyTheme(stored);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      applyTheme("dark");
    }

    var btn = document.getElementById("themeToggle");
    if (!btn) return;

    btn.addEventListener("click", function () {
      var next = document.body.classList.contains("theme-dark") ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem(THEME_KEY, next);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeToggle);
  } else {
    initThemeToggle();
  }

  /**
   * Export saved data as downloadable files (Blob + object URL).
   */
  function triggerDownload(filename, content, mime) {
    mime = mime || "text/plain;charset=utf-8";
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  window.SiftDownload = {
    /**
     * summary.txt — prefers current workspace bullets; otherwise exports all saved notes.
     * @returns {{ ok: boolean, message?: string }}
     */
    downloadSummaryTxt: function (workspaceBullets) {
      var text = "";
      if (workspaceBullets && workspaceBullets.length) {
        text = workspaceBullets.map(function (b) {
          return "• " + b;
        }).join("\n");
      } else {
        var saved = getSummaries();
        if (!saved.length) {
          return { ok: false, message: "No summary to export. Generate one in the workspace or save notes first." };
        }
        text = saved
          .map(function (note) {
            var lines = ["## " + (note.title || "Untitled"), "Saved: " + (note.createdAt || ""), ""];
            (note.bullets || []).forEach(function (b) {
              lines.push("• " + b);
            });
            return lines.join("\n");
          })
          .join("\n\n---\n\n");
      }
      triggerDownload("summary.txt", text, "text/plain;charset=utf-8");
      return { ok: true };
    },

    /** flashcards.json — all flashcards in localStorage. */
    downloadFlashcardsJson: function () {
      var cards = getFlashcards();
      if (!cards.length) {
        return { ok: false, message: "No flashcards saved yet. Generate and save some in the workspace." };
      }
      triggerDownload("flashcards.json", JSON.stringify(cards, null, 2), "application/json;charset=utf-8");
      return { ok: true };
    }
  };
})();
