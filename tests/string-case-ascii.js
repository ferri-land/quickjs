import { assert } from "./assert.js"

assert("Hello World 09_[]{}@`".toLowerCase(), "hello world 09_[]{}@`");
assert("Hello World 09_[]{}@`".toUpperCase(), "HELLO WORLD 09_[]{}@`");
assert("azAZ".toUpperCase() + "azAZ".toLowerCase(), "AZAZazaz");
assert("same".toLowerCase(), "same");
assert("".toUpperCase(), "");
assert("stra\u00dfe \u00e9".toUpperCase(), "STRASSE \u00c9");
assert("\u00c9A".toLowerCase(), "\u00e9a");
assert("\u03a3\u03a3".toLowerCase(), "\u03c3\u03c2");
const kept = "Abc", lower = kept.toLowerCase();
assert(kept, "Abc");
assert(lower, "abc");
assert(({ abc: 1 })[lower], 1);
