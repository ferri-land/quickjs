import { assert } from "./assert.js";

// Decomposed one character at a time, what a string normalizes to is put together from
// what its characters do.
const forms = ["NFC", "NFD", "NFKC", "NFKD"];
const texts = [
    "", "plain", "caf\u00e9", "cafe\u0301", "\u00a0\u00bd\u00b5", "\u1e9b\u0323", "\u212b", "\uac01\u11a8",
    "\u1100\u1161\u11a8", "\ufb01\ud83d\ude00\ud800x", "a\u0323\u0307", "a\u0307\u0323", "\u0344", "\ud834\udd5e",
    "\u0436\u0438\u0306", "\u00c5".repeat(100) + "\u0100",
];
const expected = {
    "caf\u00e9": ["caf\u00e9", "cafe\u0301", "caf\u00e9", "cafe\u0301"],
    "cafe\u0301": ["caf\u00e9", "cafe\u0301", "caf\u00e9", "cafe\u0301"],
    "\u00a0\u00bd\u00b5": ["\u00a0\u00bd\u00b5", "\u00a0\u00bd\u00b5", " 1\u20442\u03bc", " 1\u20442\u03bc"],
    "\u1e9b\u0323": ["\u1e9b\u0323", "\u017f\u0323\u0307", "\u1e69", "s\u0323\u0307"],
    "a\u0307\u0323": ["\u1ea1\u0307", "a\u0323\u0307", "\u1ea1\u0307", "a\u0323\u0307"],
    "\u1100\u1161\u11a8": ["\uac01", "\u1100\u1161\u11a8", "\uac01", "\u1100\u1161\u11a8"],
    "\ufb01\ud83d\ude00\ud800x": ["\ufb01\ud83d\ude00\ud800x", "\ufb01\ud83d\ude00\ud800x", "fi\ud83d\ude00\ud800x", "fi\ud83d\ude00\ud800x"],
    "\u0436\u0438\u0306": ["\u0436\u0439", "\u0436\u0438\u0306", "\u0436\u0439", "\u0436\u0438\u0306"],
};
for (const text of texts) {
    forms.forEach((form, at) => {
        const once = text.normalize(form);
        if (text in expected)
            assert(once, expected[text][at]);
        assert(once.normalize(form), once);
        assert(once.normalize(at & 1 ? form : form.replace("C", "D")), text.normalize(at & 1 ? form : form.replace("C", "D")));
    });
}
