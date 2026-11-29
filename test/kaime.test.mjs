import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const K = require("../kaime.js");

test("WIN5 sample is 48 + 16 with no overlap", () => {
  const state = K.sampleState();
  const view = K.buildView(state);
  assert.equal(view.blocks[0].points, 48);
  assert.equal(view.blocks[1].points, 16);
  assert.equal(view.totalPoints, 64);
  assert.equal(view.totalRight, "64点・6,400円");
  assert.equal(view.note, "組み合わせの重複なし");
  assert.equal(view.blocks[0].rows[3].groups[0].join(","), "10,3,11");
  assert.equal(view.blocks[0].rows[4].label, "ジャパンC");
});

test("WIN5 counts the same horse number in different races", () => {
  const state = K.sampleState();
  state.win5.tickets = [{ label: "", horses: ["6", "6", "6", "6", "6 7"] }];
  const view = K.buildView(state);
  assert.equal(view.blocks[0].points, 2);
});

test("WIN5 overlap is the extra points you would pay twice", () => {
  const state = K.sampleState();
  state.win5.tickets = [
    { label: "", horses: ["1 2", "1", "1", "1", "1"] },
    { label: "", horses: ["1", "1", "1", "1", "1"] },
  ];
  const view = K.buildView(state);
  assert.equal(view.totalPoints, 3);
  assert.equal(view.note, "重複 1点");
});

test("circled numbers stay separate horses", () => {
  assert.deepEqual(K.parseHorses("④⑮"), [4, 15]);
  assert.deepEqual(K.parseHorses("⑩③⑪"), [10, 3, 11]);
  assert.deepEqual(K.parseHorses("4 15 4"), [4, 15]);
  assert.deepEqual(K.parseHorses("１９"), []);
});

test("G1 sample is 2 + 3 + 4", () => {
  const state = K.sampleState();
  state.mode = "g1";
  const view = K.buildView(state);
  assert.deepEqual(view.blocks.map((b) => b.points), [2, 3, 4]);
  assert.equal(view.totalPoints, 9);
  assert.equal(view.totalRight, "9点・900円");
  assert.equal(view.subtitle, "ジャパンC");
  assert.equal(view.note, "組み合わせの重複なし");
});

test("umaren box, nagashi, and formation", () => {
  const state = K.sampleState();
  state.mode = "g1";
  state.unitYen = 100;
  state.g1.tickets = [
    ticket("umaren", "box", { box: "1 2 3 4" }),
    ticket("umaren", "nagashi", { axis: "1", opp: "1 2 3" }),
    ticket("umaren", "formation", { col1: "1 2", col2: "2 3" }),
  ];
  const view = K.buildView(state);
  assert.deepEqual(view.blocks.map((b) => b.points), [6, 2, 3]);
});

test("umatan nagashi can fix the second place", () => {
  const state = K.sampleState();
  state.mode = "g1";
  state.g1.tickets = [
    Object.assign(ticket("umatan", "nagashi", { axis: "1", opp: "2 3" }), { axisSide: "second" }),
  ];
  const view = K.buildView(state);
  assert.equal(view.blocks[0].points, 2);
  assert.equal(view.blocks[0].rows[1].groups[0].join(","), "1");
});

test("sanrenpuku box and two-horse nagashi", () => {
  const state = K.sampleState();
  state.mode = "g1";
  state.g1.tickets = [
    ticket("sanrenpuku", "box", { box: "1 2 3 4" }),
    ticket("sanrenpuku", "nagashi2", { axis: "1", axis2: "2", opp: "3 4 1" }),
  ];
  const view = K.buildView(state);
  assert.deepEqual(view.blocks.map((b) => b.points), [4, 2]);
});

test("sanrentan box and one-horse nagashi", () => {
  const state = K.sampleState();
  state.mode = "g1";
  state.g1.tickets = [
    ticket("sanrentan", "box", { box: "1 2 3" }),
    ticket("sanrentan", "nagashi", { axis: "1", opp: "2 3" }),
  ];
  const view = K.buildView(state);
  assert.deepEqual(view.blocks.map((b) => b.points), [6, 2]);
});

test("explicit lines drop duplicates and broken rows", () => {
  const state = K.sampleState();
  state.mode = "g1";
  state.g1.tickets = [
    ticket("umaren", "lines", { lines: "9-16, 9-4, 9-16, 9" }),
    ticket("umatan", "lines", { lines: "1-2, 2-1" }),
  ];
  const view = K.buildView(state);
  assert.deepEqual(view.blocks.map((b) => b.points), [2, 2]);
  assert.match(view.warnings.join(" "), /読み取れなかった/);
});

test("same kind overlaps and different kinds do not", () => {
  const state = K.sampleState();
  state.mode = "g1";
  state.g1.tickets = [
    ticket("umaren", "lines", { lines: "1-2, 1-3" }),
    ticket("umaren", "lines", { lines: "1-2" }),
    ticket("tan", "list", { list: "1" }),
  ];
  const view = K.buildView(state);
  assert.equal(view.totalPoints, 4);
  assert.equal(view.note, "重複 馬連 1点");
});

test("custom note replaces the automatic line", () => {
  const state = K.sampleState();
  state.win5.note = "本線だけ";
  const view = K.buildView(state);
  assert.equal(view.note, "本線だけ");
});

test("text export lists the races", () => {
  const text = K.viewToText(K.buildView(K.sampleState()));
  assert.match(text, /WIN5 買い目/);
  assert.match(text, /東京10R  4-15/);
  assert.match(text, /合計  64点・6,400円/);
});

function ticket(kind, method, texts) {
  return {
    label: "",
    kind,
    method,
    axisSide: "first",
    texts: Object.assign(K.blankTexts(), texts),
  };
}
