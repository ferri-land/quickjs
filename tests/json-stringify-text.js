import { assert, assertThrows } from "./assert.js"

// an escape at every place of a word, and at the end of the text
for (let before = 0; before < 20; before++) {
    for (const [c, shown] of [['"', '\\"'], ["\\", "\\\\"], ["\n", "\\n"], ["\x01", "\\u0001"], ["\x1f", "\\u001f"]]) {
        for (const after of ["", "z", "zzzzzzzzzz"]) {
            const text = "a".repeat(before) + c + after;
            assert(JSON.stringify(text), '"' + "a".repeat(before) + shown + after + '"');
            assert(JSON.parse(JSON.stringify(text)), text);
            assert(JSON.stringify({ [text]: 1 }), '{"' + "a".repeat(before) + shown + after + '":1}');
        }
    }
}
const all = String.fromCharCode(...Array.from({ length: 0x300 }, (_, i) => i));
assert(JSON.parse(JSON.stringify(all)), all);
assert(JSON.stringify("\x7f\x80\xff \xe9"), '"\x7f\x80\xff \xe9"');
assert(JSON.stringify("\ud83d\ude00\ud83d x\ude00"), '"\ud83d\ude00\\ud83d x\\ude00"');

// the buffer turns wide on the way
assert(JSON.stringify({ a: "x\"y", "\u4e2d": "z\n", b: ["\xe9", 1, -5, 1.5, null, true] }),
       '{"a":"x\\"y","\u4e2d":"z\\n","b":["\xe9",1,-5,1.5,null,true]}');
assert(JSON.stringify(["\u4e2d", { k: "a\"b".repeat(9) }], null, "\u2014"),
       '[\n\u2014"\u4e2d",\n\u2014{\n\u2014\u2014"k": "' + 'a\\"b'.repeat(9) + '"\n\u2014}\n]');

// what changes on the way
const seen = [];
const o = { a: { toJSON(k) { seen.push(k); delete o.b; o.c = 9; o.d = 1; return k; } }, b: 1, c: 2 };
assert(JSON.stringify(o), '{"a":"a","c":9}');
assert(seen.join(), "a");
const list = [{ toJSON(k) { list.length = 1; return typeof k + k; } }, 2, 3];
assert(JSON.stringify(list), '["string0",null,null]');
const getter = { get x() { getter.y = 5; return 1; }, y: 2 };
assert(JSON.stringify(getter), '{"x":1,"y":5}');

// order, holes, and what is left out
assert(JSON.stringify({ b: 1, 2: 0, a: undefined, 1: 0, [Symbol("s")]: 1, f() { } }), '{"1":0,"2":0,"b":1}');
assert(JSON.stringify([, undefined, () => 1]), "[null,null,null]");
assert(JSON.stringify(Object.defineProperty({ v: 1 }, "h", { value: 1 })), '{"v":1}');
assert(JSON.stringify(new Proxy({ a: 1, b: [2] }, {})), '{"a":1,"b":[2]}');
assert(JSON.stringify({ a: 1, b: 2, 3: 4 }, ["b", 3, "b", new String("a")]), '{"b":2,"3":4,"a":1}');
assert(JSON.stringify({ a: [1, 2] }, (k, v) => (typeof v === "number" ? v + 1 : v)), '{"a":[2,3]}');
assert(JSON.stringify({}, null, 2) + JSON.stringify([], null, 2), "{}[]");
assert(JSON.stringify(undefined), undefined);
const cycle = {};
cycle.deep = [{ cycle }];
assertThrows(TypeError, () => JSON.stringify(cycle));
const twice = {};
assert(JSON.stringify([twice, twice]), "[{},{}]");
assertThrows(TypeError, () => JSON.stringify(1n));
let deep = [];
for (let i = 0; i < 1e5; i++) deep = [deep];
assertThrows(RangeError, () => JSON.stringify(deep));
