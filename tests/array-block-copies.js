import { assert, assertArrayEquals, assertThrows } from "./assert.js";

// arrays and objects are copied as blocks where nothing of a script's has a
// part in it; where something has, it has to be asked

const log = [];
const numbers = () => [1, 2, 3, 4, 5];

// iterators
const next = Object.getPrototypeOf([][Symbol.iterator]());
const wasNext = next.next;
next.next = function () { log.push("next"); return wasNext.call(this); };
assertArrayEquals([...numbers()], numbers());
assert(new Set([1, 2]).size, 2);
assert(log.length, 6 + 3);
next.next = wasNext;
const wasIterator = Array.prototype[Symbol.iterator];
Array.prototype[Symbol.iterator] = function* () { yield "own"; };
assertArrayEquals([].concat([...numbers()]), ["own"]);
assert([...new Set(numbers())].length, 1);
Array.prototype[Symbol.iterator] = wasIterator;

// holes read the prototype
const holes = [1, , 3];
holes.length = 5;
Array.prototype[1] = "proto";
assertArrayEquals([...holes], [1, "proto", 3, undefined, undefined]);
assertArrayEquals(holes.slice(0, 3), [1, "proto", 3]);
assertArrayEquals([0].concat(holes).slice(0, 4), [0, 1, "proto", 3]);
delete Array.prototype[1];
assert(1 in holes.slice(), false);
assert(4 in [].concat(holes), false);
assert([].concat(holes).length, 5);

// adders
const wasAdd = Set.prototype.add;
Set.prototype.add = function (value) { log.push(value); return wasAdd.call(this, value * 2); };
assertArrayEquals([...new Set([1, 2])], [2, 4]);
Set.prototype.add = wasAdd;
assertArrayEquals([...new Map([[1, 2], [1, 3], [-0, 4]])].flat(), [1, 3, 0, 4]);
assertArrayEquals([...new Map([{ 0: "a", 1: "b" }])].flat(), ["a", "b"]);
assertThrows(TypeError, () => new Map([[1, 2], 3]));
assertArrayEquals([...new Set([NaN, NaN, 0, -0, "a", "a"])], [NaN, 0, "a"]);

// species
class Own extends Array {}
assert(new Own(1, 2, 3).slice(1) instanceof Own);
const odd = numbers();
odd.constructor = { [Symbol.species]: function (n) { log.push(n); return { length: 0 }; } };
assert(Array.isArray(odd.slice(1, 3)), false);
const species = Object.getOwnPropertyDescriptor(Array, Symbol.species);
Object.defineProperty(Array, Symbol.species, { value: Own, configurable: true });
assert(numbers().map((x) => x) instanceof Own);
Object.defineProperty(Array, Symbol.species, species);
assert(numbers().map((x) => x) instanceof Own, false);

// splice, and what it may not change
for (let start = -6; start <= 6; start++) {
    for (let count = 0; count <= 6; count++) {
        for (const items of [[], ["x"], ["x", "y", "z", "w"]]) {
            const fast = numbers(), slow = Object.assign(numbers(), { extra: 1 });
            const plain = { length: 5, 0: 1, 1: 2, 2: 3, 3: 4, 4: 5 };
            const taken = fast.splice(start, count, ...items);
            assertArrayEquals(taken, Array.prototype.splice.call(plain, start, count, ...items));
            assertArrayEquals(fast, Array.from(plain));
            slow.splice(start, count, ...items);
            assertArrayEquals([...slow], fast);
        }
    }
}
const fixed = numbers();
Object.defineProperty(fixed, "length", { writable: false });
assertThrows(TypeError, () => fixed.splice(0, 1));
assertThrows(TypeError, () => Object.freeze(numbers()).splice(0, 1));
assertThrows(TypeError, () => Object.preventExtensions(numbers()).splice(0, 0, 1));
assertThrows(TypeError, () => Object.freeze(numbers()).fill(0));
const own = numbers();
own.push(own);
assert(own.splice(5, 1)[0], own);
assertArrayEquals(own, numbers());

// objects
const source = { b: 1, 2: "two", a: { c: 1 }, 1: "one", [Symbol.for("s")]: 3 };
const copy = { ...source };
assertArrayEquals(Reflect.ownKeys(copy), Reflect.ownKeys(source));
copy.b = 5;
copy.d = 6;
delete copy.a;
assert(source.b, 1);
assert("d" in source, false);
assert(source.a.c, 1);
assertArrayEquals(Object.keys({ ...source, b: 9, z: 1 }), ["1", "2", "b", "a", "z"]);
let reads = 0;
const getter = { get x() { reads++; return 7; }, y: 1 };
assert(Object.getOwnPropertyDescriptor({ ...getter }, "x").value, 7);
assert(reads, 1);
assert(Object.getPrototypeOf({ ...Object.create({ p: 1 }, { q: { value: 2, enumerable: true } }) }), Object.prototype);
assert(Object.getOwnPropertyDescriptor({ ...Object.freeze({ k: 1 }) }, "k").writable);
assert(Object.getPrototypeOf({ ...Object.assign(Object.create(null), { n: 1 }) }), Object.prototype);
assertArrayEquals(Object.keys(Object.defineProperty({ a: 1, b: 2 }, "h", { value: 1 })), ["a", "b"]);

// values that are equal in more ways than one
assert([1, 1.5, 2].indexOf(1.5), 1);
assert([0.5 + 0.5, 2].indexOf(1), 0);
assert([-0].includes(0));
assert([NaN].includes(NaN));
assert([NaN].indexOf(NaN), -1);
assert(["1", 1n, null, undefined].indexOf(1), -1);
assert([1, 2, 3].indexOf(1, 5), -1);
assert([1, 2, 3].includes(3, -1));
assert([, 1].includes(undefined));

// each side of a change of the clocks, asked in turn
for (const at of [Date.UTC(2026, 2, 29, 0, 59), Date.UTC(2026, 9, 25, 0, 59), Date.UTC(1975, 0, 1), 0]) {
    const [before, after] = [new Date(at), new Date(at + 60000)];
    for (let i = 0; i < 3; i++) {
        assert(after.getHours() * 60 + after.getMinutes(), new Date(after.getTime()).getHours() * 60 + after.getMinutes());
        assert(new Date(before.getFullYear(), before.getMonth(), before.getDate(), before.getHours(), before.getMinutes()).getMinutes(), before.getMinutes());
    }
}

// flat
assertArrayEquals([[1, 2], [3, [4]], 5].flat().slice(0, 3), [1, 2, 3]);
assert([[1, [2, [3]]]].flat(Infinity).join(), "1,2,3");
assert([[1, , 3], [, ]].flat().length, 2);
assertArrayEquals([[], [], [1]].flat(), [1]);
const same = [1, 2];
assertArrayEquals([same, same].flat(), [1, 2, 1, 2]);
class Holds extends Array {}
assert(Holds.from([[1], [2]]).flat() instanceof Holds);
assertArrayEquals([1, 2].flatMap((x) => [x, x * 2]), [1, 2, 2, 4]);
const long = [1, 2];
long.length = 4;
assertArrayEquals([long, [3]].flat(), [1, 2, 3]);
