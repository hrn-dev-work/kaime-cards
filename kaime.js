/* global globalThis */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Kaime = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var MAX_HORSE = 18;
  var EXPAND_LIMIT = 100000;
  var CIRCLED = Array.from("①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳");

  var KINDS = [
    { id: "tan", label: "単勝", slots: 1, ordered: false },
    { id: "fuku", label: "複勝", slots: 1, ordered: false },
    { id: "umaren", label: "馬連", slots: 2, ordered: false },
    { id: "wide", label: "ワイド", slots: 2, ordered: false },
    { id: "umatan", label: "馬単", slots: 2, ordered: true },
    { id: "sanrenpuku", label: "三連複", slots: 3, ordered: false },
    { id: "sanrentan", label: "三連単", slots: 3, ordered: true },
  ];

  var METHOD_LABEL = {
    list: "",
    box: "ボックス",
    nagashi: "ながし",
    nagashi2: "2頭ながし",
    formation: "フォーメーション",
    lines: "通常",
  };

  function kindById(id) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i].id === id) return KINDS[i];
    return KINDS[0];
  }

  function methodsFor(kindId) {
    if (kindId === "tan" || kindId === "fuku") return ["list"];
    if (kindId === "sanrenpuku") return ["box", "nagashi", "nagashi2", "formation", "lines"];
    return ["box", "nagashi", "formation", "lines"];
  }

  function normalizeHorseText(text) {
    var s = String(text == null ? "" : text);
    for (var i = 0; i < CIRCLED.length; i++) {
      s = s.split(CIRCLED[i]).join(" " + (i + 1) + " ");
    }
    return s.normalize("NFKC");
  }

  function parseHorses(text) {
    var s = normalizeHorseText(text);
    var out = [];
    var seen = {};
    var re = /\d+/g;
    var m;
    while ((m = re.exec(s))) {
      var n = Number(m[0]);
      if (n < 1 || n > MAX_HORSE || seen[n]) continue;
      seen[n] = true;
      out.push(n);
    }
    return out;
  }

  function yen(n) {
    return Number(n || 0).toLocaleString("ja-JP") + "円";
  }

  function pointsYen(points, unit) {
    return points + "点・" + yen(points * unit);
  }

  function blankTexts() {
    return {
      list: "",
      box: "",
      axis: "",
      axis2: "",
      opp: "",
      col1: "",
      col2: "",
      col3: "",
      lines: "",
    };
  }

  function sampleWin5() {
    return {
      title: "WIN5 買い目",
      note: "",
      races: ["東京10R", "京都10R", "東京11R", "京都11R", "ジャパンC"],
      tickets: [
        { label: "", horses: ["4 15", "6 10", "6 8", "10 3 11", "9 16"] },
        { label: "", horses: ["4 15", "6 10", "6 8", "10 3", "4"] },
      ],
    };
  }

  function sampleG1() {
    return {
      title: "G1 買い目",
      raceName: "ジャパンC",
      note: "",
      tickets: [
        {
          label: "",
          kind: "tan",
          method: "list",
          axisSide: "first",
          texts: Object.assign(blankTexts(), { list: "9 16" }),
        },
        {
          label: "",
          kind: "umaren",
          method: "nagashi",
          axisSide: "first",
          texts: Object.assign(blankTexts(), { axis: "9", opp: "4 16 3" }),
        },
        {
          label: "",
          kind: "sanrenpuku",
          method: "box",
          axisSide: "first",
          texts: Object.assign(blankTexts(), { box: "3 4 9 16" }),
        },
      ],
    };
  }

  function sampleState() {
    return {
      unitYen: 100,
      transparent: false,
      mode: "win5",
      win5: sampleWin5(),
      g1: sampleG1(),
    };
  }

  function emptyWin5Ticket() {
    return { label: "", horses: ["", "", "", "", ""] };
  }

  function emptyG1Ticket() {
    return {
      label: "",
      kind: "umaren",
      method: "box",
      axisSide: "first",
      texts: blankTexts(),
    };
  }

  function comboKey(nums, ordered) {
    var copy = nums.slice();
    if (!ordered) copy.sort(function (a, b) { return a - b; });
    return copy.join("-");
  }

  function walkColumns(columns, ordered, unique) {
    var keys = new Set();
    var steps = 0;
    var aborted = false;
    function rec(i, acc, used) {
      if (aborted) return;
      if (i === columns.length) {
        keys.add(comboKey(acc, ordered));
        return;
      }
      var col = columns[i];
      for (var c = 0; c < col.length; c++) {
        var n = col[c];
        if (unique && used[n]) continue;
        steps += 1;
        if (steps > EXPAND_LIMIT) {
          aborted = true;
          return;
        }
        if (unique) used[n] = true;
        acc.push(n);
        rec(i + 1, acc, used);
        acc.pop();
        if (unique) used[n] = false;
      }
    }
    rec(0, [], {});
    if (aborted) return { keys: null, aborted: true };
    return { keys: keys, aborted: false };
  }

  function parseExplicit(text, slots, ordered) {
    var s = normalizeHorseText(text);
    var parts = s.split(/[,、\n/／]+/);
    var keys = new Set();
    var groups = [];
    var skipped = 0;
    var seenPart = false;
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (!part) continue;
      seenPart = true;
      var nums = [];
      var re = /\d+/g;
      var m;
      var ok = true;
      while ((m = re.exec(part))) {
        var n = Number(m[0]);
        if (n < 1 || n > MAX_HORSE) ok = false;
        nums.push(n);
      }
      if (!ok || nums.length !== slots) {
        skipped += 1;
        continue;
      }
      var uniq = {};
      var unique = true;
      for (var j = 0; j < nums.length; j++) {
        if (uniq[nums[j]]) unique = false;
        uniq[nums[j]] = true;
      }
      if (!unique) {
        skipped += 1;
        continue;
      }
      var key = comboKey(nums, ordered);
      if (keys.has(key)) continue;
      keys.add(key);
      groups.push(nums.slice());
    }
    return { keys: keys, groups: groups, skipped: skipped, empty: !seenPart };
  }

  function countExtra(sets) {
    var counts = new Map();
    for (var i = 0; i < sets.length; i++) {
      sets[i].forEach(function (k) {
        counts.set(k, (counts.get(k) || 0) + 1);
      });
    }
    var extra = 0;
    counts.forEach(function (c) {
      if (c > 1) extra += c - 1;
    });
    return extra;
  }

  function resolveWin5(data, unit) {
    var warnings = [];
    var blocks = [];
    var keySets = [];
    var total = 0;
    var unchecked = false;
    var races = (data.races || []).slice(0, 5);
    while (races.length < 5) races.push("");
    for (var t = 0; t < data.tickets.length; t++) {
      var ticket = data.tickets[t];
      var cols = [];
      var rows = [];
      for (var r = 0; r < 5; r++) {
        var horses = parseHorses((ticket.horses || [])[r] || "");
        cols.push(horses);
        var name = String(races[r] || "").trim() || "レース" + (r + 1);
        rows.push({ label: name, groups: [horses] });
      }
      var emptyLeg = cols.some(function (c) { return c.length === 0; });
      var points = 0;
      var keys = new Set();
      if (!emptyLeg) {
        points = cols.reduce(function (a, c) { return a * c.length; }, 1);
        if (points > EXPAND_LIMIT) {
          unchecked = true;
          warnings.push("第" + (t + 1) + "口は点数が多いので、重複は見ていません");
        } else {
          var expanded = walkColumns(cols, true, false);
          if (expanded.aborted || !expanded.keys) {
            unchecked = true;
          } else {
            keys = expanded.keys;
          }
        }
      }
      keySets.push(keys);
      total += points;
      var left = String(ticket.label || "").trim() || "第" + (t + 1) + "口";
      blocks.push({ left: left, right: pointsYen(points, unit), rows: rows, points: points });
    }
    var extra = unchecked ? null : countExtra(keySets);
    return { blocks: blocks, total: total, extra: extra, unchecked: unchecked, warnings: warnings };
  }

  function g1Columns(ticket, kind) {
    var texts = ticket.texts || blankTexts();
    var method = methodsFor(kind.id).indexOf(ticket.method) >= 0 ? ticket.method : methodsFor(kind.id)[0];
    var warnings = [];
    if (kind.slots === 1 || method === "list") {
      var list = parseHorses(texts.list);
      return {
        method: "list",
        direct: true,
        keys: new Set(list.map(function (n) { return String(n); })),
        rows: [{ label: "馬番", groups: [list] }],
        warnings: warnings,
      };
    }
    if (method === "lines") {
      var parsed = parseExplicit(texts.lines, kind.slots, kind.ordered);
      if (parsed.skipped) warnings.push("読み取れなかった組み合わせを省きました");
      return {
        method: method,
        keys: parsed.keys,
        rows: [{ label: "買い目", groups: parsed.groups }],
        warnings: warnings,
        direct: true,
      };
    }
    if (method === "box") {
      var box = parseHorses(texts.box);
      if (box.length < kind.slots) warnings.push(kind.label + "のボックスは" + kind.slots + "頭以上です");
      var columns = [];
      for (var i = 0; i < kind.slots; i++) columns.push(box);
      return {
        method: method,
        columns: columns,
        ordered: kind.ordered,
        rows: [{ label: "馬番", groups: [box] }],
        warnings: warnings,
      };
    }
    if (method === "formation") {
      var n = kind.slots;
      var labels = kind.ordered ? ["1着", "2着", "3着"] : ["1列", "2列", "3列"];
      var cols = [];
      var rows = [];
      for (var c = 0; c < n; c++) {
        var horses = parseHorses(texts["col" + (c + 1)]);
        cols.push(horses);
        rows.push({ label: labels[c], groups: [horses] });
        if (!horses.length) warnings.push(labels[c] + "の馬番が空です");
      }
      return { method: method, columns: cols, ordered: kind.ordered, rows: rows, warnings: warnings };
    }
    if (method === "nagashi2") {
      var a1 = parseHorses(texts.axis)[0];
      var a2 = parseHorses(texts.axis2)[0];
      var opp = parseHorses(texts.opp).filter(function (n) { return n !== a1 && n !== a2; });
      var axes = [];
      if (a1) axes.push(a1);
      if (a2 && a2 !== a1) axes.push(a2);
      if (axes.length < 2) warnings.push("軸は2頭にしてください");
      return {
        method: method,
        columns: axes.length === 2 ? [[a1], [a2], opp] : [[], [], []],
        ordered: false,
        rows: [
          { label: "軸", groups: [axes] },
          { label: "相手", groups: [opp] },
        ],
        warnings: warnings,
      };
    }
    var axisList = parseHorses(texts.axis);
    var axis = axisList[0];
    if (axisList.length > 1) warnings.push("軸は1頭にしました");
    var opponents = parseHorses(texts.opp).filter(function (n) { return n !== axis; });
    if (!axis) warnings.push("軸馬を入れてください");
    if (kind.id === "umatan") {
      var side = ticket.axisSide === "second" ? "second" : "first";
      var firstCol = side === "first" ? (axis ? [axis] : []) : opponents;
      var secondCol = side === "first" ? opponents : (axis ? [axis] : []);
      return {
        method: method,
        axisSide: side,
        columns: [firstCol, secondCol],
        ordered: true,
        rows: [
          { label: "1着", groups: [firstCol] },
          { label: "2着", groups: [secondCol] },
        ],
        warnings: warnings,
      };
    }
    if (kind.id === "sanrentan") {
      return {
        method: method,
        columns: [axis ? [axis] : [], opponents, opponents],
        ordered: true,
        rows: [
          { label: "1着", groups: [axis ? [axis] : []] },
          { label: "2・3着", groups: [opponents] },
        ],
        warnings: warnings,
      };
    }
    var slots = kind.slots;
    var nagashiCols = [axis ? [axis] : []];
    for (var s = 1; s < slots; s++) nagashiCols.push(opponents);
    return {
      method: method,
      columns: nagashiCols,
      ordered: false,
      rows: [
        { label: "軸", groups: [axis ? [axis] : []] },
        { label: "相手", groups: [opponents] },
      ],
      warnings: warnings,
    };
  }

  function headerLeft(index, ticket, kind, method, axisSide) {
    var name = String(ticket.label || "").trim() || "第" + (index + 1) + "口";
    if (!kind) return name;
    var methodLabel = METHOD_LABEL[method] || "";
    if (kind.id === "umatan" && method === "nagashi") {
      methodLabel = axisSide === "second" ? "ながし2着" : "ながし1着";
    }
    var tail = kind.label + (methodLabel ? " " + methodLabel : "");
    return name + "　" + tail;
  }

  function resolveG1(data, unit) {
    var warnings = [];
    var blocks = [];
    var byKind = {};
    var total = 0;
    var unchecked = false;
    for (var t = 0; t < data.tickets.length; t++) {
      var ticket = data.tickets[t];
      var kind = kindById(ticket.kind);
      var built = g1Columns(ticket, kind);
      for (var w = 0; w < built.warnings.length; w++) warnings.push("第" + (t + 1) + "口: " + built.warnings[w]);
      var keys = built.direct ? built.keys : null;
      if (!built.direct) {
        var hasEmpty = (built.columns || []).some(function (c) { return !c.length; });
        if (hasEmpty) keys = new Set();
        else {
          var expanded = walkColumns(built.columns, built.ordered, true);
          if (expanded.aborted || !expanded.keys) {
            unchecked = true;
            keys = new Set();
            warnings.push("第" + (t + 1) + "口は点数が多いので、重複は見ていません");
          } else keys = expanded.keys;
        }
      }
      var points = keys ? keys.size : 0;
      total += points;
      if (!byKind[kind.id]) byKind[kind.id] = [];
      byKind[kind.id].push(keys || new Set());
      blocks.push({
        left: headerLeft(t, ticket, kind, built.method, built.axisSide),
        right: pointsYen(points, unit),
        rows: built.rows,
        points: points,
      });
    }
    var extra = 0;
    var parts = [];
    if (!unchecked) {
      for (var i = 0; i < KINDS.length; i++) {
        var id = KINDS[i].id;
        if (!byKind[id]) continue;
        var n = countExtra(byKind[id]);
        extra += n;
        if (n) parts.push(KINDS[i].label + " " + n + "点");
      }
    }
    return {
      blocks: blocks,
      total: total,
      extra: unchecked ? null : extra,
      extraParts: parts,
      unchecked: unchecked,
      warnings: warnings,
    };
  }

  function autoNote(resolved, g1) {
    if (resolved.unchecked) return "点数が多いため、重複は確認していません";
    if (!resolved.blocks.length) return "";
    if (!resolved.total) return "点数がありません";
    if (resolved.extra > 0) {
      if (g1 && resolved.extraParts && resolved.extraParts.length) return "重複 " + resolved.extraParts.join("・");
      return "重複 " + resolved.extra + "点";
    }
    return "組み合わせの重複なし";
  }

  function unitOf(state) {
    var n = Math.floor(Number(state.unitYen));
    if (!isFinite(n) || n < 1) n = 100;
    return n;
  }

  function buildView(state) {
    var unit = unitOf(state);
    var mode = state.mode === "g1" ? "g1" : "win5";
    var data = mode === "g1" ? state.g1 : state.win5;
    var resolved = mode === "g1" ? resolveG1(data, unit) : resolveWin5(data, unit);
    var custom = String(data.note || "").trim();
    var subtitle = "";
    if (mode === "g1") subtitle = String(data.raceName || "").trim();
    return {
      mode: mode,
      title: String(data.title || "").trim() || (mode === "g1" ? "G1 買い目" : "WIN5 買い目"),
      subtitle: subtitle,
      blocks: resolved.blocks,
      totalLeft: "合計",
      totalRight: pointsYen(resolved.total, unit),
      totalPoints: resolved.total,
      note: custom || autoNote(resolved, mode === "g1"),
      warnings: resolved.warnings,
      transparent: !!state.transparent,
    };
  }

  function viewToText(view) {
    var lines = [view.title];
    if (view.subtitle) lines.push(view.subtitle);
    lines.push("");
    for (var i = 0; i < view.blocks.length; i++) {
      var b = view.blocks[i];
      lines.push(b.left + "  " + b.right);
      for (var r = 0; r < b.rows.length; r++) {
        var row = b.rows[r];
        var horses = row.groups.map(function (g) { return g.join("-"); }).filter(Boolean).join("  ");
        lines.push(row.label + "  " + horses);
      }
      lines.push("");
    }
    lines.push(view.totalLeft + "  " + view.totalRight);
    if (view.note) lines.push(view.note);
    return lines.join("\n");
  }

  return {
    KINDS: KINDS,
    METHOD_LABEL: METHOD_LABEL,
    MAX_HORSE: MAX_HORSE,
    kindById: kindById,
    methodsFor: methodsFor,
    parseHorses: parseHorses,
    normalizeHorseText: normalizeHorseText,
    yen: yen,
    pointsYen: pointsYen,
    blankTexts: blankTexts,
    sampleState: sampleState,
    sampleWin5: sampleWin5,
    sampleG1: sampleG1,
    emptyWin5Ticket: emptyWin5Ticket,
    emptyG1Ticket: emptyG1Ticket,
    buildView: buildView,
    viewToText: viewToText,
    resolveWin5: resolveWin5,
    resolveG1: resolveG1,
  };
});
