# Joins, maps and folds

The entry `@mark1russell7/collections/structure` gives each collection the same four parts: a join, an empty value, a map and a fold. A program that needs one of them imports it, and does not write a second one.

The parts have a plain form. A record holds the functions, and it has no class:

| Type | Fields | Meaning |
| --- | --- | --- |
| `Semigroup` | `combine` | joins two values. The order of the joins does not change the result |
| `Monoid` | `empty`, `combine` | a semigroup with a value of nothing |
| `Lattice` | `meet`, `join` | the largest value below two values, and the smallest value above them |

## The fold

`foldMap(monoid, items, f)` changes each item to a summary and joins the summaries in order. It reads any iterable: an array, `arrayList`, `linkedList`, a summary tree or a set.

```ts
import assert from "node:assert/strict";
import { linkedList } from "@mark1russell7/collections";
import { foldMap, listMonoid } from "@mark1russell7/collections/structure";

const sum = { empty: 0, combine: (a: number, b: number) => a + b };
const size = (word: string): number => word.length;

assert.equal(foldMap(sum, ["one", "three"], size), 8);
assert.equal(foldMap(sum, linkedList(["one", "three"]), size), 8);

// The fold of a join is the join of the folds
const words = listMonoid<string>();
const [left, right] = [["one"], ["three", "two"]];
assert.equal(foldMap(sum, words.combine(left, right), size), foldMap(sum, left, size) + foldMap(sum, right, size));
```

A fold reads each item. A [summary tree](summary-tree.md) with the same monoid keeps the result after each edit, and an edit of one item then takes logarithmic time. `SummaryMonoid` is a second name of `Monoid`, so one record serves both.

```ts
import assert from "node:assert/strict";
import * as Tree from "@mark1russell7/collections/summary-tree";
import { countMonoid } from "@mark1russell7/collections/structure";

const lengths = { monoid: countMonoid, measure: (word: string) => word.length };
const tree = Tree.of(lengths, ["one", "three"]);
assert.equal(Tree.summary(tree), 8);
assert.equal(Tree.summary(Tree.set(tree, 0, "eleven")), 11);
```

`countMonoid` is the sum of counts. It stops at `Number.MAX_SAFE_INTEGER`, so each result is an exact integer.

## The list

- `listMonoid()` joins two lists. The empty value is the empty list.
- `listMonad` has `of`, `map` and `flatMap`. Each one gives the function the item only, and not the index.

These functions read any iterable and give an array.

```ts
import assert from "node:assert/strict";
import { listMonad, listMonoid } from "@mark1russell7/collections/structure";

assert.deepEqual(listMonoid<number>().combine([1, 2], [3]), [1, 2, 3]);
assert.deepEqual(listMonad.map(["1", "2"], Number.parseInt as (text: string) => number), [1, 2]);
assert.deepEqual(listMonad.flatMap(["ab", "c"], (word) => word), ["a", "b", "c"]);
assert.deepEqual(listMonad.of(1), [1]);
```

A join copies its two lists. To join many lists, use `flatMap`, which reads each item one time.

## The object

An object is a table from texts to values. Its type is `Table<V>`, and one key with its value is a `Pair<V>`.

| Function | Result |
| --- | --- |
| `objectOf(pairs, values)` | an object from pairs. The values of one key join with `values` |
| `pairsOf(object)` | the pairs, sorted by the UTF-16 code units of the keys |
| `valueAt(object, key)` | the value of an own key, or `undefined` |
| `objectMonoid(values)` | the merge of two objects, and the object with no key |
| `mapValues(object, f)` | the same keys with new values |
| `mapKeys(object, f, values)` | new keys with the same values. The values of keys that become equal join with `values` |

The parameter `values` is a `Semigroup`. The value `last` keeps the last value, and it is the default of `objectOf`. The merge with `last` gives the same result as the spread of two objects. The merge with a sum adds the values.

```ts
import assert from "node:assert/strict";
import { countMonoid, last, mapKeys, mapValues, objectMonoid, objectOf, pairsOf } from "@mark1russell7/collections/structure";

const [monday, tuesday] = [{ tea: 1, milk: 2 }, { tea: 3 }];
assert.deepEqual(objectMonoid<number>(last).combine(monday, tuesday), { ...monday, ...tuesday });
assert.deepEqual(objectMonoid(countMonoid).combine(monday, tuesday), { tea: 4, milk: 2 });

assert.deepEqual(pairsOf(monday), [["milk", 2], ["tea", 1]]);
assert.deepEqual(objectOf(pairsOf(monday)), monday);
assert.deepEqual(mapValues(monday, (n) => n * 10), { tea: 10, milk: 20 });
assert.deepEqual(mapKeys({ ab: 1, ac: 2, b: 3 }, (key) => key.slice(0, 1), countMonoid), { a: 3, b: 3 });
```

### The order of the keys

An object lists its keys in the order of the language. The array indexes come first, from small to large. The other keys come after them, in the order of the inserts. The merge keeps this order, as the spread does. `pairsOf` does not use it. It sorts the keys, so two equal objects give two equal lists.

`mapKeys` also reads the keys in the sorted order. When two keys become equal, the value of the smaller old key is on the left. With a join that commutes, two maps are equal to one map of the two functions together. With `last`, this law holds only when no keys become equal.

### The keys that each object inherits

The keys `__proto__` and `constructor` are safe. Each function makes own keys, so no key changes a prototype. Use `valueAt` to read a key that can be absent, because `object["constructor"]` gives an inherited function.

```ts
import assert from "node:assert/strict";
import { objectOf, valueAt } from "@mark1russell7/collections/structure";

const words = objectOf([["__proto__", 1], ["constructor", 2]]);
assert.deepEqual(Object.keys(words), ["__proto__", "constructor"]);
assert.equal(valueAt(words, "__proto__"), 1);
assert.equal(valueAt({}, "constructor"), undefined);
```

## The structures as data

The names in capital letters describe the same operations as plain data. Each structure names its carrier, its operations and the laws that it claims. The items are texts, which stand for items of any type. A tool that knows the form can test each law, and `TYPES` gives it the list of all the types.

| Type | Domain | Codec | Structures | Maps |
| --- | --- | --- | --- | --- |
| list | `LISTS` | `LIST_JSON` | `LIST_JOIN`, `LIST_MONAD` | `LIST_LENGTH` to `COUNT_ADD` |
| object | `OBJECTS` | `OBJECT_JSON` | `OBJECT_MERGE`, `OBJECT_VALUES`, `PAIR_JOIN` over `PAIRS` | `PAIRS_TO_OBJECT`, `OBJECT_TO_PAIRS` |

`TEXTS` is the domain of the items. `COUNTS` is the domain of the counts.

A field `refuted` holds a law that does not hold, with the values that show it:

```ts
import assert from "node:assert/strict";
import { LIST_JOIN, TYPES } from "@mark1russell7/collections/structure";

const [entry] = LIST_JOIN.refuted;
assert.equal(entry.law, "commutative");
const [a, b] = entry.arguments;
assert.notDeepEqual(LIST_JOIN.op.apply(a, b), LIST_JOIN.op.apply(b, a));
assert.equal(TYPES[0].domain.name, "List");
```
