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

## The structures as data

The names in capital letters describe the same operations as plain data. Each structure names its carrier, its operations and the laws that it claims. The items are texts, which stand for items of any type. A tool that knows the form can test each law, and `TYPES` gives it the list of all the types.

| Type | Domain | Codec | Structures | Maps |
| --- | --- | --- | --- | --- |
| list | `LISTS` | `LIST_JSON` | `LIST_JOIN`, `LIST_MONAD` | `LIST_LENGTH` to `COUNT_ADD` |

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
