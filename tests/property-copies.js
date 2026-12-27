import { assert, assertArrayEquals } from "./assert.js";

const text = (object) => Reflect.ownKeys(object).map((key) => `${String(key)}=${String(object[key])}`).join();
const mark = Symbol("mark"), hidden = Symbol("hidden");

// assign, spread and rest agree on what is copied and in which order
const source = { b: 1, [mark]: 2, a: 3, 1: 4, 0: 5 };
Object.defineProperty(source, "quiet", { value: 6 });
Object.defineProperty(source, hidden, { value: 7 });
assert(text(Object.assign({}, source)), "0=5,1=4,b=1,a=3,Symbol(mark)=2");
assert(text({ ...source }), "0=5,1=4,b=1,a=3,Symbol(mark)=2");
const { a, ...rest } = source;
assert(a + text(rest), "30=5,1=4,b=1,Symbol(mark)=2");
const mixed = { x: 1, [mark]: 2, y: 3 };
assert(text(Object.assign({ y: 0, z: 9 }, mixed)), "y=3,z=9,x=1,Symbol(mark)=2");
const { [mark]: marked, x, ...left } = mixed;
assert(marked + x + text(left), "3y=3");
assert(text(Object.assign({}, null, undefined, 1, "ab", [7], { c: 1 })), "0=7,1=b,c=1");

// assign sets, so that setters and what is read-only have their say; spread defines
let log = [];
const heir = Object.create({ set v(value) { log.push(value); }, get v() { return "got"; } });
Object.assign(heir, { v: 1, w: 2 });
assert(log.join() + Object.keys(heir).join(), "1w");
const own = JSON.parse('{"__proto__": {"inherited": 1}, "k": 1}');
assert(Object.assign({}, own).inherited, 1);
assert(Object.hasOwn({ ...own }, "__proto__"), true);
Object.defineProperty(Object.prototype, "guarded", { value: 1, configurable: true });
let thrown = "";
try {
    Object.assign({}, { guarded: 2 });
} catch (error) {
    thrown = error.name;
}
assert(thrown, "TypeError");
assert({ ...{ guarded: 2 } }.guarded, 2);
delete Object.prototype.guarded;
assert(Object.assign({}, { toString: 1 }).toString, 1);

// getters run once each, in order, and may change what comes after them
log = [];
const changing = {
    get one() { log.push("one"); changing.two = 20; delete changing.three; changing.four = 4; return 1; },
    two: 2,
    three: 3,
};
const copy = Object.assign({}, changing);
assert(copy.one + "," + copy.two + "," + copy.three + "," + copy.four + log, "1,20,undefined,undefinedone");
const self = { p: 1, q: 2 };
assert(Object.assign(self, self) === self && text(self) === "p=1,q=2");
assertArrayEquals(Object.keys(Object.assign(Object.freeze({}), {})), []);
class Fields { f = 1; #g = 2; static read(o) { return o.#g; } }
assert(text({ ...new Fields() }), "f=1");

// parts of arrays
const list = [1, 2, 3, 4, 5];
assertArrayEquals(list.slice(1, 3), [2, 3]);
assertArrayEquals(list.slice(-2), [4, 5]);
assertArrayEquals(list.slice(4, 2), []);
const shrunk = list.slice({ valueOf() { list.length = 3; return 1; } });
assert(shrunk.length === 4 && shrunk[1] === 3 && !(2 in shrunk));
assert(list.slice(0, 9).length, 3);
const holes = [1, , 3];
assert(1 in holes.slice(), false);
const longer = [1, 2];
longer.length = 4;
assert(longer.slice().length, 4);
const spliced = [1, 2, 3, 4];
assertArrayEquals(spliced.splice(1, 2, "a", "b", "c"), [2, 3]);
assertArrayEquals(spliced, [1, "a", "b", "c", 4]);
assertArrayEquals([].concat(spliced.splice(0)), [1, "a", "b", "c", 4]);
assert(spliced.length, 0);

// arguments of a call that is spread
const count = (...all) => all.length;
for (const size of [0, 1, 15, 16, 17, 100])
    assert(count(...Array(size).fill(0)), size);
assert(count(...[1, , 3]), 3);
assert(count.apply(null, longer), 4);
function writes(first) { first = "changed"; arguments[1] = "too"; return first; }
const given = ["kept", "also"];
assert(writes(...given), "changed");
assertArrayEquals(given, ["kept", "also"]);
assert(count.apply(null, { length: 2, 0: 1 }), 2);
assert(new Date(...[2020, 0, 2]).getDate(), 2);
const emptied = [{}, {}];
assert(((one, two) => { emptied.length = 0; return typeof one + typeof two; })(...emptied), "objectobject");
