import { assert, assertArrayEquals, assertThrows } from "./assert.js";

// test() and match() leave out the match object only where nobody can tell

const sticky = /a/y;
assert(sticky.test("aab"));
assert(sticky.lastIndex, 1);
assert(sticky.test("aab"));
assert(sticky.test("aab"), false);
assert(sticky.lastIndex, 0);

const seen = [];
class Own extends RegExp {
    exec(text) {
        const match = super.exec(text);
        seen.push(match && match[0]);
        return match && { 0: `<${match[0]}>` };
    }
}
assert(new Own("b").test("abc"));
assertArrayEquals("a1b22".match(new Own("\\d+", "g")), ["<1>", "<22>"]);
assertArrayEquals(seen, ["b", "1", "22", null]);

const frozen = Object.freeze(/a/g);
assertThrows(TypeError, () => frozen.test("a"));
assertArrayEquals("\u{1F600}x".match(/(?:)/gu), ["", "", ""]);
assertArrayEquals("caf\u00e9 \u4e2d\u6587".match(/\S+/g), ["caf\u00e9", "\u4e2d\u6587"]);
assert("abc".match(/x/g), null);
// more captures than there is room for on the stack
assert(/(a)(b)(c)(d)(e)(f)(g)(h)(i)(j)/.test("abcdefghij"));

// what built-ins append to may be another's array
class Taken extends Array {
    static get [Symbol.species]() {
        return function () { return Object.preventExtensions([]); };
    }
}
assertThrows(TypeError, () => Taken.from([1, 2]).map((x) => x));
const fixed = Object.defineProperty([], "length", { writable: false });
class Fixed extends Array {
    static get [Symbol.species]() { return function () { return fixed; }; }
}
assertThrows(TypeError, () => Fixed.from([1, 2]).filter(() => true));
assert(fixed.length, 0);

// a callback that changes what is gone over
const shrinking = [1, 2, 3, 4];
assertArrayEquals(shrinking.map((x) => { shrinking.length = 2; return x; }).slice(0, 2), [1, 2]);
const joined = [{ toString() { joined.length = 1; return "a"; } }, "b", "c"];
assert(joined.join("-"), "a--");
