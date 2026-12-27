import { assert } from "./assert.js"

// an integer is appended to the string itself where there is room
function build(start, n) {
    let s = start;
    for (let i = 0; i < n; i++)
        s += i;
    return s;
}
const digits = Array.from({ length: 200 }, (_, i) => String(i)).join("");
assert(build("", 200), digits);
assert(build("a", 200), "a" + digits);
assert(build("\u4e2d", 200), "\u4e2d" + digits);
assert(build("\xe9", 200), "\xe9" + digits);
assert("x" + -2147483648, "x-2147483648");
assert("x" + 2147483647, "x2147483647");
assert("" + 0, "0");
assert(`a${1}b${-2}c`, "a1b-2c");

// and never to one that somebody else has
const kept = "key" + build("", 3);
const longer = kept + 7;
assert(kept, "key012");
assert(longer, "key0127");
const o = { ab1: 1 };
let name = "a" + "b".repeat(1);
name += 1;
assert(o[name], 1);
name += 2;
assert(name, "ab12");
assert(o.ab1, 1);
assert(Object.keys(o)[0], "ab1");

// nor to a part of a longer one
const text = "0123456789".repeat(400);
let part = text.slice(10, 3000);
part += 42;
assert(part.length, 2992);
assert(part.endsWith("42"));
assert(text, "0123456789".repeat(400));
let few = text.slice(5, 9);
few += 1;
assert(few, "56781");
assert(text.slice(0, 12), "012345678901");
