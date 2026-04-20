/**
 * Heuristic summarization: sentence split + scoring
 * Exposes: window.SiftSummary
 */
(function () {
  var STOP = {
    the: 1,
    and: 1,
    for: 1,
    with: 1,
    that: 1,
    this: 1,
    from: 1,
    have: 1,
    has: 1,
    was: 1,
    were: 1,
    are: 1,
    but: 1,
    not: 1,
    into: 1,
    their: 1,
    they: 1,
    them: 1,
    its: 1,
    can: 1,
    will: 1,
    would: 1,
    about: 1,
    which: 1,
    when: 1,
    your: 1,
    you: 1,
    our: 1,
    also: 1,
    than: 1,
    then: 1,
    such: 1,
    over: 1,
    more: 1,
    most: 1,
    other: 1,
    some: 1,
    any: 1,
    each: 1,
    many: 1,
    much: 1,
    very: 1,
    just: 1,
    like: 1,
    because: 1,
    while: 1,
    where: 1,
    who: 1,
    how: 1,
    what: 1,
    why: 1
  };

  /** Portable sentence split (no RegExp lookbehind). */
  function splitSentences(text) {
    var cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) return [];
    var parts = [];
    var buf = "";
    for (var i = 0; i < cleaned.length; i++) {
      buf += cleaned[i];
      if (/[.!?]/.test(cleaned[i])) {
        var next = cleaned[i + 1];
        if (next === undefined || /\s/.test(next)) {
          var s = buf.trim();
          if (s) parts.push(s);
          buf = "";
          while (cleaned[i + 1] === " ") i++;
        }
      }
    }
    var tail = buf.trim();
    if (tail) parts.push(tail);
    return parts;
  }

  function scoreSentence(s) {
    var words = s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    var meaningful = 0;
    for (var i = 0; i < words.length; i++) {
      if (!STOP[words[i]]) meaningful++;
    }
    var lenScore = Math.min(s.length / 40, 4);
    var wordScore = Math.min(meaningful / 6, 4);
    return lenScore + wordScore;
  }

  function uniqueBest(sentences, limit) {
    var scored = sentences.map(function (s) {
      return { s: s, score: scoreSentence(s) };
    });
    scored.sort(function (a, b) {
      return b.score - a.score;
    });
    var out = [];
    var seen = {};
    for (var i = 0; i < scored.length && out.length < limit; i++) {
      var key = scored[i].s.slice(0, 48).toLowerCase();
      if (seen[key]) continue;
      seen[key] = 1;
      out.push(scored[i].s);
    }
    return out;
  }

  function generate(text) {
    var sents = splitSentences(text);
    if (!sents.length) return [];

    var target = Math.max(4, Math.min(8, Math.round(sents.length / 5)));
    target = Math.min(target, sents.length);

    var bullets = uniqueBest(sents, target);

    bullets.sort(function (a, b) {
      return sents.indexOf(a) - sents.indexOf(b);
    });

    return bullets.map(function (b) {
      return b.replace(/\s+/g, " ").trim();
    });
  }

  function titleFromText(text) {
    var line = (text || "")
      .split(/\r?\n/)
      .map(function (l) {
        return l.trim();
      })
      .filter(Boolean)[0];
    if (!line) return "Untitled note";
    return line.length > 72 ? line.slice(0, 69) + "…" : line;
  }

  window.SiftSummary = {
    generate: generate,
    titleFromText: titleFromText,
    splitSentences: splitSentences
  };
})();

/**
 * API helpers for workspace AJAX fetching.
 * Exposes: window.SiftSummaryAPI
 */
(function () {
  async function fetchJson(url) {
    var res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      throw new Error("Request failed with status " + res.status);
    }
    return res.json();
  }

  async function fetchWikipediaExtract(topic) {
    var cleanTopic = String(topic || "").trim();
    if (!cleanTopic) {
      throw new Error("Please enter a topic first.");
    }

    var endpoint = "https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(cleanTopic);
    var data = await fetchJson(endpoint);

    if (!data || !data.extract) {
      throw new Error("Topic not found or no summary available.");
    }
    return data.extract;
  }

  async function fetchRandomQuote() {
    var endpoint = "https://api.quotable.io/random";
    var data = await fetchJson(endpoint);

    if (!data || !data.content) {
      throw new Error("Could not load demo content.");
    }
    return data.content;
  }

  /**
   * Unified summary API used by workspace flow.
   * Always returns an array for non-empty input.
   */
  function generateSummary(text) {
    var raw = String(text || "").trim();
    if (!raw) return [];

    if (!window.SiftSummary || typeof window.SiftSummary.generate !== "function") {
      throw new Error("Summary engine is unavailable.");
    }

    var bullets = window.SiftSummary.generate(raw);
    if (!Array.isArray(bullets)) {
      throw new Error("Summary engine returned invalid data.");
    }

    if (!bullets.length) {
      // Fallback: never return empty for non-empty input.
      var fallback = window.SiftSummary.splitSentences(raw).slice(0, 3);
      return fallback.length ? fallback : [raw];
    }

    return bullets;
  }

  window.SiftSummaryAPI = {
    generateSummary: generateSummary,
    fetchWikipediaExtract: fetchWikipediaExtract,
    fetchRandomQuote: fetchRandomQuote
  };
})();
