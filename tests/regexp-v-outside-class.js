import { assert, assertThrows } from "./assert.js"

// what is reserved inside a class is an ordinary character outside of one
assert(/^a-b$/v.test("a-b"));
assert(/^a\/b$/v.test("a/b"));
assert(new RegExp("^a/b$", "v").test("a/b"));
assert(/^a::b@@c&&d~~e$/v.test("a::b@@c&&d~~e"));
assert(/^[a\-b]+$/v.test("a-b"));
for (const source of ["[a::b]", "[(]", "[a-]", "]", "}", "\\-"])
    assertThrows(SyntaxError, () => new RegExp(source, "v"));
