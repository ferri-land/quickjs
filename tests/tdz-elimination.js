import { assert, assertThrows } from "./assert.js"

const tdz = (f) => assertThrows(ReferenceError, f);

// a use before the declaration is seen whichever way it is reached
tdz(() => { x; let x = 1; });
tdz(() => { x = 2; let x = 1; });
tdz(() => { let x = x; });
tdz(() => { typeof x; let x; });
tdz(() => { switch (1) { case 0: let x = 1; break; case 1: x; } });
tdz(() => { switch (1) { case 0: let x = 1; case 1: x; } });
tdz(() => { const f = () => x; f(); let x = 1; });
tdz(() => { for (let i = 0; i < 2; i++) { if (i == 1) x; let x = i; } });
tdz(() => { for (let i = 0; i < 2; i++) { switch (i) { case 0: let x = 1; break; case 1: x; } } });
tdz(() => { let n = 0; for (;;) { if (n++) { x; } let x = 1; continue; } });
tdz(() => { try { throw 1 } catch (e) { x; let x; } });
tdz(() => { try { x } finally { } let x; });
tdz(() => { for (let x of [x]) { } });
tdz(() => { for (let x in { a: x }) { } });
tdz(() => { new C; class C { } });
tdz(() => { class C extends C { } });
tdz(() => { l: { if (true) break l; let x = 1; } { y; let y = 1; } });
tdz(() => { (function () { x; })(); let x; });
tdz(() => { let [a = b, b] = [undefined, 1]; });
tdz(() => { let { a = b, b } = { b: 1 }; });
assertThrows(ReferenceError, () => new (class extends Object { constructor() { this; super(); } }));
assertThrows(ReferenceError, () => new (class extends Object { constructor(c) { if (c) super(); this; } })(false));
assertThrows(ReferenceError, () => new (class extends Object { constructor() { super(); super(); } }));

// and none that is after it
function sum(n) { let s = 0; for (let i = 0; i < n; i++) { const d = i * 2; s += d; } return s; }
assert(sum(5), 20);
function closures() { const all = []; for (let i = 0; i < 3; i++) { let j = i; all.push(() => [i, j++, j]); i += 0; } return all.map((f) => f().join()).join(";"); }
assert(closures(), "0,0,1;1,1,2;2,2,3");
function sw(v) { switch (v) { case 0: let x = 5; return x; case 1: x = 7; return x; default: return 0; } }
assert(sw(0), 5);
assert(sw(2), 0);
tdz(() => sw(1));
function fin(t) { let r = []; try { let a = 1; r.push(a); if (t) throw a; } catch (e) { let b = e; r.push(b + 1); } finally { let c = r.length; r.push(c); } return r.join(); }
assert(fin(false), "1,1");
assert(fin(true), "1,2,2");
function fresh() { const seen = []; for (let i = 0; i < 2; i++) { let x; seen.push(x); x = i; seen.push(x); } return seen; }
assert(fresh().map(String).join(), "undefined,0,undefined,1");
function* gen() { let a = 1; yield a; for (let b = a; b < 3; b++) { const c = b; yield c; } a++; yield a; }
assert([...gen()].join(), "1,1,2,2");
function labels() { let n = 0; outer: for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) { if (j == 1) continue outer; const k = i + j; n += k; } } return n; }
assert(labels(), 3);
assert((() => { const c = 1; try { c = 2; } catch (e) { return e instanceof TypeError; } })());
assert((() => { let x = 1; eval("x = 2"); return x; })(), 2);
