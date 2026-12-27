import { assert } from "./assert.js";

// a script that compiles another regexp into the one that is being matched frees
// the bytecode of the first

let unrelated;
const recompiles = (regexp, flags) => ({
    valueOf() {
        regexp.compile("b", flags);
        unrelated = new RegExp("c", "g");
        return 0;
    },
});

// replace() does not ask for the constructor
const regexp = new RegExp("a", "g");
Object.defineProperty(regexp, "constructor", {
    get() {
        regexp.lastIndex = recompiles(regexp, "g");
        return RegExp;
    },
});
assert("ccc".replace(regexp, ""), "ccc");
assert(regexp.source, "a");
assert(unrelated, undefined);

// but converts lastIndex where the regexp is sticky
for (const call of [
    (sticky) => "bcc".replace(sticky, ""),
    (sticky) => sticky.exec("bcc") && "cc",
    (sticky) => sticky.test("bcc") && "cc",
    (sticky) => "bcc".match(sticky) && "cc",
]) {
    const sticky = new RegExp("a", "y");
    unrelated = undefined;
    sticky.lastIndex = recompiles(sticky, "y");
    assert(call(sticky), "cc");
    assert(sticky.source, "b");
    assert(unrelated.source, "c");
}

// and calls back between the matches
const calling = new RegExp("a", "g");
assert("aca".replace(calling, () => {
    calling.compile("b", "g");
    unrelated = new RegExp("d", "g");
    return "";
}), "c");
assert(calling.source, "b");
assert(unrelated.source, "d");
