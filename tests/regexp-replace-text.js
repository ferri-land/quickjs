import { assert } from "./assert.js";

// a replacement without a "$" goes in as it is, every other is spelled out

assert("a-b-c".replace(/-/g, "+"), "a+b+c");
assert("a-b-c".replace(/-/g, "$&$&"), "a--b--c");
assert("a-b-c".replace(/-/g, "\u4e2d"), "a\u4e2db\u4e2dc");
assert("\u4e2d-\u6587".replace(/-/g, "+"), "\u4e2d+\u6587");
assert("abc".replace(/(?:)/g, "."), ".a.b.c.");
assert("\u{1F600}x".replace(/(?:)/gu, "."), ".\u{1F600}.x.");
assert("abc".replace(/x/g, "y"), "abc");
assert("".replace(/^/g, "y"), "y");
assert("aab".replace(/a/gy, "x"), "xxb");
assert("baa".replace(/a/gy, "x"), "baa");
assert("abab".replace(/(a)(b)/g, "xy"), "xyxy");

const re = /a/g;
re.lastIndex = 2;
assert("aaa".replace(re, "b"), "bbb");
assert(re.lastIndex, 0);

// what a script put in the way still counts
const claims = Object.defineProperty(/a/, "flags", { value: "" });
assert("aaa".replace(claims, "b"), "baa");
let calls = 0;
class Own extends RegExp {
    exec(text) { calls++; return super.exec(text); }
}
assert("aa".replace(new Own("a", "g"), "b"), "bb");
assert(calls, 3);
for (const text of ["XXX", ""]) {
    const wide = Object.defineProperty(/^|\udf06/g, "unicode", { value: true });
    assert("\ud834\udf06".replace(wide, text), text + "\ud834\udf06");
}
