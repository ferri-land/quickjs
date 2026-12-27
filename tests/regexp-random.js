import { assert } from "./assert.js";

// Random patterns on random texts. The answers are those that V8 gives, as one number.
let state = 1;
const random = (below) => {
    state = (state * 48271) % 2147483647;
    return state % below;
};
const pick = (list) => list[random(list.length)];
const atoms = ["a", "b", "c", "\\d", "\\w", "\\s", "\\S", ".", "[ab]", "[^a]", "[a-c]", "[^\\n]", "x", "é", "\\W", "-", "[\\w-]", "A", "\\b", "^", "$", ",", "k", "ſ", "[^é]", "\\D"];
const quantifiers = ["", "", "", "*", "+", "?", "*?", "+?", "{2}", "{1,3}", "{0,2}?", "{2,}", "{0}"];
const term = (depth) => {
    const kind = random(10);
    let atom;
    if (depth > 0 && kind === 0)
        atom = "(" + alternatives(depth - 1) + ")";
    else if (depth > 0 && kind === 1)
        atom = "(?:" + alternatives(depth - 1) + ")";
    else if (depth > 0 && kind === 2)
        return pick(["(?=", "(?!", "(?<=", "(?<!"]) + alternatives(depth - 1) + ")";
    else if (kind === 3 && depth < 3)
        return "\\1";
    else
        atom = pick(atoms);
    return atom === "\\b" || atom === "^" || atom === "$" ? atom : atom + pick(quantifiers);
};
const sequence = (depth) => {
    let text = "";
    const count = 1 + random(4);
    for (let i = 0; i < count; i++)
        text += term(depth);
    return text;
};
const alternatives = (depth) => {
    let text = sequence(depth);
    while (random(4) === 0)
        text += "|" + sequence(depth);
    return text;
};
const narrow = ["a", "b", "c", "x", "1", "2", " ", "-", ",", "\n", "é", "A", "k", "K", "_"];
const wide = ["ж", "\u{1F600}", "ſ", "\u212a", "\u2028"];
let hash = 0;
for (let i = 0; i < 5000; i++) {
    const source = alternatives(3);
    const flags = pick(["", "g", "i", "m", "s", "u", "iu", "y", "gi", "v"]);
    let regexp, said = "";
    try {
        regexp = new RegExp(source, flags);
    } catch {
        said = "E";
    }
    for (let j = 0; regexp && j < 4; j++) {
        let text = "";
        const length = random(9);
        for (let at = 0; at < length; at++)
            text += j === 3 && random(4) === 0 ? pick(wide) : pick(narrow);
        regexp.lastIndex = 0;
        const match = regexp.exec(text);
        said += (match ? match.index + ":" + JSON.stringify([...match]) + regexp.lastIndex : "n") + ";";
    }
    for (let at = 0; at < said.length; at++)
        hash = (hash * 31 + said.charCodeAt(at)) | 0;
}
assert(hash, 1132653543);

// a greedy loop gives back what it took one by one, also within others
assert("aaab".match(/a*ab/)[0], "aaab");
assert(/^(\w+)(\w)(\w)$/.exec("abcd").slice(1).join(), "ab,c,d");
assert(/^(?:(\d+),?){2,3}$/.exec("12,345,6")[1], "6");
assert(/^(?:\w{2,3}\d*x)+$/.test("ab1xcd22xefg3x"), true);
assert(/(?:a{2,4}b*){2}c/.exec("aaaabbaac")[0], "aaaabbaac");
assert(/(?<=(\d+))x/.exec("a123x")[1], "123");
assert(/[^,]*,[^,]*$/.exec("a,b,c")[0], "b,c");
assert(/\s+$/.exec("a  b  ").index, 4);
assert(/\w+\u0416/.test("abc"), false);
assert("x".repeat(100000).match(/x*$/)[0].length, 100000);
