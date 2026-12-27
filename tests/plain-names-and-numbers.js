import * as std from "qjs:std";
import { assert, assertArrayEquals, assertThrows } from "./assert.js";

// for-in reads the names where the object has them
{
    const names = (object, each) => {
        const seen = [];
        for (const name in object) {
            seen.push(name);
            each?.(name);
        }
        return seen.join();
    };
    const hidden = Symbol("hidden");
    const object = { b: 1, a: 2, [hidden]: 3 };
    Object.defineProperty(object, "quiet", { value: 1, enumerable: false });
    assert(names(object), "b,a");
    assert(names({ b: 1, 2: 1, a: 1, 1: 1 }), "1,2,b,a");
    assert(names({ a: 1, 4294967294: 1, 4294967295: 1 }), "4294967294,a,4294967295");
    assert(names({ __proto__: { p: 1, a: 1 }, a: 1 }), "a,p");
    assert(names({ __proto__: { 0: 1 }, a: 1 }), "a,0");
    assert(names({ __proto__: ["x"], a: 1 }), "a,0");
    assert(names({ __proto__: [], a: 1 }), "a");
    assert(names(Object.create(null, { z: { enumerable: true } })), "z");
    assert(names(null) + names(undefined) + names(1), "");
    assert(names("ab"), "0,1");
    assert(names(["x", , "y"]), "0,2");

    const shrinking = { a: 1, b: 2, c: 3, d: 4 };
    assert(names(shrinking, (name) => { if (name === "a") delete shrinking.c; }), "a,b,d");
    const back = { a: 1, b: 2, c: 3 };
    assert(names(back, (name) => { if (name === "a") { delete back.c; back.c = 1; } }), "a,b,c");
    const growing = { a: 1, b: 2 };
    assert(names(growing, (name) => { growing[name + name.length] = 1; }), "a,b");
    const changing = { a: 1, b: 2 };
    let sum = 0;
    for (const name in changing) {
        changing.b = 5;
        sum += changing[name];
    }
    assert(sum, 6);
    // the object is held by nothing else
    for (const name in { only: {} }) {
        std.gc();
        assert(name, "only");
    }
}

// keys, values and entries
{
    const object = { b: 1, a: { deep: true }, [Symbol()]: 3 };
    Object.defineProperty(object, "quiet", { value: 1 });
    assertArrayEquals(Object.keys(object), ["b", "a"]);
    assert(Object.values(object)[1], object.a);
    assert(JSON.stringify(Object.entries(object)), '[["b",1],["a",{"deep":true}]]');
    assertArrayEquals(Object.keys({ x: 1, 1: 1, 0: 1 }), ["0", "1", "x"]);
    assertArrayEquals(Object.keys({}), []);
    const keys = Object.keys(object);
    keys.push("more");
    keys[0] = "other";
    assertArrayEquals(keys, ["other", "a", "more"]);
    assertArrayEquals(Object.keys(object), ["b", "a"]);

    let log = "";
    const getters = { get a() { log += "a"; delete this.b; return 1; }, b: 2, c: 3 };
    assert(JSON.stringify(Object.entries(getters)), '[["a",1],["c",3]]');
    assert(log, "a");
    assertArrayEquals(Object.keys(new Proxy({ a: 1, b: 2 }, {})), ["a", "b"]);
    assertArrayEquals(Object.keys("ab"), ["0", "1"]);
    class Fields { one = 1; #two = 2; three() {} }
    assertArrayEquals(Object.keys(new Fields()), ["one"]);
}

// fill
{
    const filled = new Array(5).fill(7);
    assertArrayEquals(filled, [7, 7, 7, 7, 7]);
    filled.push(8);
    assert(filled.length, 6);
    const part = new Array(5).fill(1, 1, 3);
    assert(part.length === 5 && !(0 in part) && part[1] === 1 && !(3 in part));
    const some = [1, 2];
    some.length = 5;
    some.fill(9, 1, 4);
    assert(some.length === 5 && some[0] === 1 && some[1] === 9 && some[3] === 9 && !(4 in some));
    const shared = {};
    const holds = new Array(3).fill(shared);
    assert(holds[0] === shared && holds[2] === shared);
    class Own extends Array {}
    assert(new Own(3).fill(1) instanceof Own);
    const said = [];
    Object.defineProperty(Array.prototype, 1, { set(value) { said.push(value); }, configurable: true });
    const through = new Array(3).fill(4);
    delete Array.prototype[1];
    assertArrayEquals(said, [4]);
    assert(1 in through, false);
    assertThrows(TypeError, () => Object.freeze(new Array(2)).fill(1));
    assertThrows(RangeError, () => new Array(-1));
    assertThrows(RangeError, () => new Array(1.5));
    assert(new Array(4294967295).length, 4294967295);
}

// text to numbers
{
    const same = (text, number) => {
        assert(Object.is(Number(text), number), true, `Number(${JSON.stringify(text)})`);
    };
    for (const [text, number] of [
        ["0", 0], ["-0", -0], ["-0.0", -0], ["7", 7], [" 12 ", 12], ["2147483647", 2147483647],
        ["2147483648", 2147483648], ["-2147483648", -2147483648], ["1.5", 1.5], ["-1.25", -1.25],
        ["0.1", 0.1], [".5", 0.5], ["5.", 5], ["3.14159", 3.14159], ["1e3", 1000], ["1.5e-3", 0.0015],
        ["0x1f", 31], ["0b11", 3], ["0o17", 15], ["010", 10], ["00.5", 0.5], ["999999999999999", 999999999999999],
        ["9007199254740993", 9007199254740992], ["0.000001", 0.000001], ["123456789.123456", 123456789.123456],
        ["1_0", NaN], ["1.2.3", NaN], [".", NaN], ["-", NaN], ["--1", NaN], ["1n", NaN], ["+5", 5], ["1 2", NaN],
        ["", 0], ["Infinity", Infinity], ["-Infinity", -Infinity],
    ])
        same(text, number);
    assert(parseInt("123abc"), 123);
    assert(parseInt("12.9"), 12);
    assert(parseInt("1e3"), 1);
    assert(parseInt("08"), 8);
    assert(parseInt("0x10"), 16);
    assert(parseInt("0x10", 10), 0);
    assert(Object.is(parseInt("-0"), -0));
    assert(parseInt("1_000"), 1);
    assert(parseInt("99999999999999999999"), 100000000000000000000);
    assert(parseFloat("3.5px"), 3.5);
    assert(parseFloat("1.5e2x"), 150);
    assert(parseFloat("1.5.5"), 1.5);
    assert(Number.isNaN(parseFloat("px")));
    for (let i = 0; i < 20000; i++) {
        const number = Math.round(Math.random() * 1e9) / 10 ** (i % 10);
        same(String(number), number);
    }
}

// numbers to text: the shortest digits that read back, the nearest of them
{
    for (const text of [
        "0.1", "0.2", "0.30000000000000004", "1.5", "-2.75", "123456.789", "0.001", "0.0009999", "0.000001", "1e-7",
        "1.234e-7", "1e+21", "123456789012345680000", "5e-324", "1.7976931348623157e+308", "2.2250738585072014e-308",
        "4503599627370495.5", "9007199254740991", "9007199254740992", "1566276044805768.2", "0.3333333333333333",
        "5.075883674631299e-116", "6.84940421565126e-195", "6.483618076376552e+178", "100", "1000000000000000100",
    ])
        assert(String(Number(text)), text);
    const bits = new Uint32Array(2), number = new Float64Array(bits.buffer);
    for (let i = 0; i < 50000; i++) {
        bits[0] = Math.random() * 2 ** 32;
        bits[1] = Math.random() * 2 ** 32;
        if (Number.isFinite(number[0]))
            assert(Number(String(number[0])), number[0]);
    }
    for (let exponent = -1074; exponent < 1024; exponent++)
        assert(Number(String(2 ** exponent)), 2 ** exponent);
}

// one character
{
    const text = "aé\u0000\u00ff\u0416";
    assertArrayEquals([...text], text.split(""));
    assert(text[1] + text.charAt(1) + text.at(1) + text.slice(1, 2), "éééé");
    let built = text[0];
    built += "b";
    assert(built === "ab" && text[0] === "a" && "a" === "ab"[0]);
    const byName = { a: 1 };
    assert(byName["xa"[1]], 1);
}

// what is written of short strings
{
    for (const text of ["", "a", "ab", "abc", "abcd", "abcde", "abcdef", "abcdefg", "abcdefgh", "abcdefghijklmnopq"]) {
        assert(JSON.stringify(text), `"${text}"`);
        assert(JSON.stringify({ [text]: text }), `{"${text}":"${text}"}`);
        for (let at = 0; at < text.length; at++) {
            for (const [raw, escaped] of [['"', '\\"'], ["\\", "\\\\"], ["\n", "\\n"], ["\u0001", "\\u0001"], ["\u007f", "\u007f"], ["é", "é"], ["Ж", "Ж"]]) {
                const before = text.slice(0, at), after = text.slice(at + 1);
                assert(JSON.stringify(before + raw + after), `"${before}${escaped}${after}"`);
            }
        }
    }
}
