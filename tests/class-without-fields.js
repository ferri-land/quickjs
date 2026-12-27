import { assert, assertThrows } from "./assert.js";

// a constructor has no part in fields that aren't there, and has in those that are,
// wherever in the class they stand
class Bare {}
assert(Object.getPrototypeOf(new Bare()), Bare.prototype);
assertThrows(TypeError, () => Bare());
class Late { constructor() { this.seen = this.field; } field = 1; }
assert(new Late().seen, 1);
class Private { constructor() { this.ok = #secret in this; } #secret = 1; }
assert(new Private().ok, true);
class Methods { constructor(x) { this.x = x; } #hidden() { return this.x; } get() { return this.#hidden(); } }
assert(new Methods(3).get(), 3);
class Static { static count = 5; constructor() { this.own = 1; } }
assert(Static.count + new Static().own, 6);
class More extends Bare { constructor() { super(); this.a = 1; } }
assert(new More().a, 1);
class Field extends Bare { b = 2; }
assert(new Field().b, 2);
class Arrow extends Bare { constructor() { const make = () => super(); make(); } }
assert(new Arrow() instanceof Bare);
class ArrowField extends Bare { c = 3; constructor() { const make = () => super(); make(); } }
assert(new ArrowField().c, 3);
class Evals extends Bare { constructor() { eval("super()"); } }
assert(new Evals() instanceof Evals);
class EvalsField extends Bare { d = 4; constructor() { eval("super()"); } }
assert(new EvalsField().d, 4);
class Spread extends Bare { constructor(...rest) { super(...rest); this.n = rest.length; } }
assert(new Spread(1, 2).n, 2);
class Defaults { constructor(x = this.value(), { y } = { y: 2 }) { this.sum = x + y; } value() { return 1; } }
assert(new Defaults().sum, 3);
class Outer { constructor() { class Inner { z = 9; } this.inner = new Inner(); } }
assert(new Outer().inner.z, 9);
class OuterField { e = new (class {})(); }
assert(typeof new OuterField().e, "object");

// objects keep what they get, however much more or less than was expected
class Grows { constructor(n) { for (let i = 0; i < n; i++) this["p" + i] = i; } }
for (const n of [0, 1, 2, 3, 40, 5, 31, 32, 33, 0, 100]) {
    const made = new Grows(n);
    assert(Object.keys(made).length, n);
    for (let i = 0; i < n; i++)
        assert(made["p" + i], i);
    for (let i = 0; i < n; i += 2)
        delete made["p" + i];
    made.last = "x";
    for (let i = 1; i < n; i += 2)
        assert(made["p" + i], i);
    assert(made.last, "x");
    const copy = { ...made }, assigned = Object.assign({ first: 0 }, made);
    assert(copy.last + assigned.last + assigned.first, "xx0");
}
const wide = { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 10, k: 11, l: 12, m: 13, n: 14, o: 15, p: 16, q: 17,
    r: 18, s: 19, t: 20, u: 21, v: 22, w: 23, x: 24, y: 25, z: 26, a1: 27, b1: 28, c1: 29, d1: 30, e1: 31, f1: 32, g1: 33 };
assert(Object.values(wide).reduce((sum, x) => sum + x), 561);
assert(JSON.stringify({ a: 1, ["b"]: 2, get c() { return 3; }, ...{ d: 4, a: 5 }, __proto__: null, "2": 6 }),
    '{"2":6,"a":5,"b":2,"c":3,"d":4}');
Object.defineProperty(wide, "a", { get() { return this.b; } });
assert(wide.a, 2);
