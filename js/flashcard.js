/**
 * Flashcard generation + shuffle helper
 * Exposes: window.SiftFlashcards
 * Depends: window.SiftSummary (splitSentences) when loaded on pages that call generateFromText
 */
(function () {
  function trim(s) {
    return (s || "").replace(/\s+/g, " ").trim();
  }

  function makeCard(front, back) {
    return { front: trim(front), back: trim(back) };
  }

  function uniqPush(arr, card) {
    if (!card.front || !card.back) return;
    var key = (card.front + "|" + card.back).toLowerCase();
    for (var i = 0; i < arr.length; i++) {
      var k = (arr[i].front + "|" + arr[i].back).toLowerCase();
      if (k === key) return;
    }
    arr.push(card);
  }

  /**
   * Patterns:
   *  - "X is ..." / "X are ..."
   *  - "X: ..."
   *  - "X — ..." / "X - ..."
   */
  function fromDefinitions(text) {
    var cards = [];
    var lines = text.split(/\r?\n/).map(trim).filter(Boolean);

    var defIs = /^(.{2,80}?)\s+is\s+(.{2,})/i;
    var defAre = /^(.{2,80}?)\s+are\s+(.{2,})/i;
    var colon = /^(.{2,80}?):\s+(.{2,})/;
    var dash = /^(.{2,80}?)\s[–—-]\s+(.{2,})/;

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var m = line.match(defIs) || line.match(defAre) || line.match(colon) || line.match(dash);
      if (!m) continue;
      var subject = m[1].replace(/^[\s"'“”]+|[\s"'“”]+$/g, "");
      var rest = m[2];
      if (!subject || !rest) continue;
      uniqPush(cards, makeCard("What is " + subject + "?", rest));
    }
    return cards;
  }

  function firstClause(s) {
    var t = trim(s);
    var cut = t.split(/[,;:]/)[0];
    return cut.length < 12 ? t : cut;
  }

  function fallbackFromSentences(text, need, existing) {
    var sents = window.SiftSummary.splitSentences(text);
    var out = existing.slice();
    for (var i = 0; i < sents.length && out.length < need; i++) {
      var s = sents[i];
      if (s.length < 40) continue;
      var topic = firstClause(s);
      uniqPush(out, makeCard("Explain in your own words: " + topic + ".", s));
    }
    return out;
  }

  function generateFromText(text) {
    var min = 5;
    var cards = fromDefinitions(text);
    cards = fallbackFromSentences(text, Math.max(min, 3), cards);

    if (cards.length < 3) {
      cards = fallbackFromSentences(text, 5, cards);
    }

    return cards.slice(0, 40);
  }

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  window.SiftFlashcards = {
    generateFromText: generateFromText,
    shuffle: shuffle
  };
})();
