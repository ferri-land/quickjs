import { assert } from "./assert.js";

// a search looks only where a match can begin; here it is held against one
// that a sticky expression makes at each place

const texts = [
    "", "a", "b", "xxabbbc", "foo", "xfoo", "FOO", "the end", "a\nb\nfoo",
    "aab".repeat(20) + "foo", "caf\u00e9 \u00c9", "\u4e2d\u6587foo\u4e2d", "\u{1F600}a\u{1F600}",
    "\ud83d", "a\udc00b", "K\u212a\u017fsS", "0a1b22", "-12.5e3", "\u00b5\u03bc", "y x", "[]{}",
];
const sources = [
    "a", "foo", "a(b+)c", "(a)|b", "x|y", "foo|bar|b", "a?b", "a*foo", "(?:a|b)*c", "[a-z]+", "[^a]", "\\d+",
    "\\d*", "^a", "^foo", "^", "$", "a$", "(?=b)", "(?!a).", "(?<=a)b", "(?<!a)b", ".", "[]", "[^]", "",
    "(?:)a", "(a)?b", "((a)|(b))c?", "k", "s", "\u00b5", "\u00e9", "\u4e2d", "\\u{1F600}", "\\ud83d", "\\udc00",
    "[\u0000-\u00ff]", "[\u4e00-\u9fff]", "\\w+", "\\s", "\\bfoo", "(?:^a|b)", "a{2}", "a{0,2}b", "(?<n>a)\\k<n>",
    "[a-c0-9_-]+\\.", "(?:a|)b", "|a", "a||b", "(?:x?|y)z", "e(?:n|x)d",
];
for (const source of sources) {
    for (const flags of ["", "i", "m", "s", "u", "iu", "v"]) {
        let search, step;
        try {
            search = new RegExp(source, flags + "g");
            step = new RegExp(source, flags + "y");
        } catch {
            continue;
        }
        const wide = /[uv]/.test(flags);
        for (const text of texts) {
            for (let from = 0; from <= text.length; from++) {
                let expected = null;
                for (let at = from; at <= text.length && !expected; at++) {
                    const isInside = wide && at > 0 && /^[\ud800-\udbff][\udc00-\udfff]$/.test(text.slice(at - 1, at + 1));
                    if (isInside && at !== from)
                        continue;
                    step.lastIndex = at;
                    expected = step.exec(text);
                }
                search.lastIndex = from;
                const found = search.exec(text);
                const show = (match) => JSON.stringify(match && [match.index, ...match]);
                assert(show(found), show(expected), `${search} from ${from} in ${JSON.stringify(text)}`);
            }
        }
    }
}
