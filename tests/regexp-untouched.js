import { assert } from "./assert.js";

// a regexp that nothing of a script's stands on is run in one go; with a property of its
// own it is asked for everything as the specification has it, and both answer the same
const sources = ["-", "a", "\\d", "\\w+", "", "b*", "(a)(b)?", "(?:)", "$", "^", "\\b", "[^]", ".", "(x)|(y)", "a|", "(?=b)", "(\\d)(\\w)?", "\u{1F600}", "é+", "(?<n>a)(?<m>b)?", "\\s*,\\s*", "[,;]"];
const flags = ["", "g", "i", "gi", "u", "gu", "gv", "y", "gy", "gm", "s", "d", "gd"];
const texts = ["", "a", "ab", "a-b-c", "aabbab", "x1y22z", "a, b ,c;d", "\u{1F600}a\u{1F600}", "éé é", "line\nline", "abcabc".repeat(5), "\ud83d", "yxyx"];
const withs = ["+", "", "[$&]", "$1", "\u{1F600}", (...all) => `<${all.map(String).join("|")}>`, () => "", (all) => ({ toString: () => all + all })];
const run = (regexp, call) => {
    let answer;
    try {
        answer = call(regexp);
    } catch (error) {
        answer = error.name;
    }
    return JSON.stringify([answer, answer?.index, answer?.groups, regexp.lastIndex]);
};
let count = 0;
for (const source of sources) {
    for (const flag of flags) {
        for (const text of texts) {
            const calls = [
                (regexp) => text.match(regexp),
                (regexp) => text.split(regexp),
                (regexp) => text.split(regexp, 2),
                (regexp) => text.split(regexp, 0),
                (regexp) => text.split(regexp, -1),
                (regexp) => text.search(regexp),
                (regexp) => regexp.global && [...text.matchAll(regexp)].map((found) => [found, found.index]),
                ...withs.map((put) => (regexp) => text.replace(regexp, put)),
            ];
            for (const last of [0, 1, 3, -1, 100]) {
                for (const call of calls) {
                    const plain = new RegExp(source, flag), asked = new RegExp(source, flag);
                    asked.own = 1;
                    plain.lastIndex = asked.lastIndex = last;
                    assert(run(plain, call), run(asked, call), `/${source}/${flag} on ${JSON.stringify(text)} from ${last}: ${call}`);
                    count++;
                }
            }
        }
    }
}
assert(count > 100000, true);

// what a script puts in the way is asked
const proto = RegExp.prototype;
const said = [];
const withOwn = (name, descriptor, body) => {
    const was = Object.getOwnPropertyDescriptor(proto, name);
    Object.defineProperty(proto, name, { configurable: true, ...descriptor });
    try {
        body();
    } finally {
        Object.defineProperty(proto, name, was);
    }
};
withOwn("exec", { value(text) { said.push("exec"); return null; }, writable: true }, () => {
    assert("aa".replace(/a/g, "b"), "aa");
    assert("aa".match(/a/g), null);
    assert("aa".split(/a/).length, 1);
});
assert(said.length > 3, true);
withOwn("flags", { get() { return ""; } }, () => assert("aa".replace(/a/g, "b"), "ba"));
withOwn("global", { get() { return true; } }, () => assert(/a/.flags, "g"));
withOwn("unicode", { get() { said.push("unicode"); return false; } }, () => "a".replace(/a/g, "b"));
assert(said.at(-1), "unicode");
assert("aa".replace(/a/g, "b"), "bb");
const exec = proto.exec;
proto.exec = function (text) { said.push("assigned"); return exec.call(this, text); };
assert("aa".replace(/a/g, "b"), "bb");
assert(said.at(-1), "assigned");
proto.exec = exec;

// what a callback does to the regexp comes too late
const changing = /a/g;
assert("aaa".replace(changing, () => { changing.compile("b"); changing.lastIndex = 2; return "c"; }), "ccc");
assert(changing.source, "b");
assert("ab".replace(/a|b/g, (all, at, text) => `${at}${text}`), "0ab1ab");
let deep = 0;
assert("aa".replace(/a/g, () => ("bb".replace(/b/g, () => ++deep))), "1234");
let thrown;
try {
    "aa".replace(/a/g, () => { throw new Error("out"); });
} catch (error) {
    thrown = error.message;
}
assert(thrown, "out");
const frozen = Object.freeze(/a/g);
try {
    thrown = "aa".replace(frozen, "b");
} catch (error) {
    thrown = error.name;
}
assert(thrown, "TypeError");
class Own extends RegExp { exec(text) { return null; } }
assert("aa".replace(new Own("a", "g"), "b"), "aa");
