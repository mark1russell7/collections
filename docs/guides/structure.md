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

## The bag

A bag is an object that holds the count of each item. A count is an integer of 1 or more, and an item that does not occur has no key.

- `bagOf(items)` counts the items of a list.
- `bagMonoid` joins two bags. The join is the merge of two objects with a sum, and the empty value is the bag with no item.
- `mapBag(bag, f)` changes each item. The counts of items that become equal are added.
- A fold of a bag is a fold of its pairs.

```ts
import assert from "node:assert/strict";
import { bagMonoid, bagOf, countMonoid, foldMap, mapBag, pairsOf } from "@mark1russell7/collections/structure";

const cart = bagOf(["tea", "milk", "tea"]);
assert.deepEqual(cart, { tea: 2, milk: 1 });
assert.deepEqual(bagMonoid.combine(cart, { milk: 1 }), { tea: 2, milk: 2 });
assert.deepEqual(mapBag(cart, (item) => item.slice(0, 1)), { t: 2, m: 1 });
assert.equal(foldMap(countMonoid, pairsOf(cart), ([, count]) => count), 3);
```

## The set

The functions of the sets get `make`, a function that gives an empty set. Thus the caller selects `hashSet` or `treeSet`, with its own equality or order.

- `setLattice(make)` has the intersection as `meet` and the union as `join`.
- `unionMonoid(make)` has the union as `combine`. Each read of `empty` gives a new set, because a set can change.
- `setOf(make, items)` and `setOfBag(make, bag)` make a set from a list and from a bag.
- `mapSet(make, set, f)` makes the set of the results of `f`.
- `rangeLattice` is the same lattice for the [range sets](range-sets.md).

Each operation makes a new set and changes no input.

```ts
import assert from "node:assert/strict";
import { treeSet } from "@mark1russell7/collections";
import { bagOf, foldMap, mapSet, rangeLattice, setLattice, setOf, setOfBag, unionMonoid } from "@mark1russell7/collections/structure";

const make = () => treeSet<string>();
const { meet, join } = setLattice(make);
const [tea, milk] = [setOf(make, ["cup", "tea"]), setOf(make, ["cup", "milk"])];
assert.deepEqual([...join(tea, milk)], ["cup", "milk", "tea"]);
assert.deepEqual([...meet(tea, milk)], ["cup"]);
assert.deepEqual([...setOfBag(make, bagOf(["b", "a", "b"]))], ["a", "b"]);
assert.deepEqual([...mapSet(make, tea, (word) => word.slice(0, 1))], ["c", "t"]);
assert.deepEqual([...foldMap(unionMonoid(make), ["ab", "bc"], (word) => setOf(make, word))], ["a", "b", "c"]);
assert.deepEqual(rangeLattice.join([{ start: 0, end: 4 }], [{ start: 2, end: 6 }]), [{ start: 0, end: 6 }]);
```

The maps from a list to its bag and from a bag to its set keep the join. The bag of two joined lists is the join of the two bags, and its set is the union of the two sets.

## The tree

A `Tree<T>` is a value and a list of children. A document, a page of components and a folder are trees. A node does not change, so two trees can share it.

| Function | Result |
| --- | --- |
| `treeOf(value, children)` | a tree. With no children, it is a leaf |
| `foldTree(tree, f)` | one result. The function `f` gets a value and the results of its children |
| `mapTree(tree, f)` | the same shape with new values |
| `treePlaces(tree)` | each node with its place, a parent before its children |
| `pathOf(place)` | the path of a place: the index of a child at each level |
| `treeAt(tree, path)` | the node at a path, or `undefined` |
| `treeRows(tree)`, `treeOfRows(rows)` | a flat list with the value and the count of children of each node, and the way back |

One fold gives a count, a height or a drawing:

```ts
import assert from "node:assert/strict";
import { foldTree, mapTree, pathOf, treeAt, treeOf, treeOfRows, treePlaces, treeRows } from "@mark1russell7/collections/structure";

const docs = treeOf("docs", [treeOf("guides", [treeOf("lists"), treeOf("maps")]), treeOf("api")]);
assert.equal(foldTree<string, number>(docs, (_name, counts) => counts.reduce((a, b) => a + b, 1)), 5);
assert.equal(foldTree<string, number>(docs, (_name, heights) => 1 + Math.max(0, ...heights)), 3);
assert.equal(foldTree<string, string>(docs, (name, parts) => `${name}(${parts.join(" ")})`), "docs(guides(lists() maps()) api())");

assert.deepEqual([...treePlaces(docs)].map(pathOf), [[], [0], [0, 0], [0, 1], [1]]);
assert.equal(treeAt(docs, [0, 1])?.value, "maps");
assert.equal(mapTree(docs, (name) => name.length).value, 4);

assert.deepEqual(treeRows(docs), [["docs", 2], ["guides", 2], ["lists", 0], ["maps", 0], ["api", 0]]);
assert.deepEqual(treeOfRows(treeRows(docs)), docs);
```

These functions are not recursive. A tree with 100,000 levels causes no stack error. `structuredClone` of such a tree does cause one, so copy or write its rows.

### A summary at each node

`summedTrees(spec)` makes trees that keep a summary at each node. The spec has a monoid and a measure, as the spec of a [summary tree](summary-tree.md) has. A summary tree keeps the summary of a list, and this tree keeps the summary of each node of a tree.

- `of(tree)` makes the summaries of a tree.
- `node(value, children)` makes one node.
- `edit(tree, path, f)` replaces the node at a path. It makes new nodes only from the edit to the root, and the new tree shares the other nodes.

A `SummedTree` is a `Tree` too, so each function of a tree reads it.

```ts
import assert from "node:assert/strict";
import { countMonoid, diffTree, pathOf, summedTrees, treeOf } from "@mark1russell7/collections/structure";

const sizes = summedTrees({ monoid: countMonoid, measure: (size: number) => size });
const folder = sizes.of(treeOf(0, [treeOf(0, [treeOf(3), treeOf(4)]), treeOf(5)]));
assert.equal(folder.summary, 12);

const edited = sizes.edit(folder, [0, 1], ({ children }) => sizes.node(10, children));
assert.equal(edited.summary, 18);
assert.equal(edited.children[1], folder.children[1]);

const grown = sizes.edit(folder, [0], ({ value, children }) => sizes.node(value, [...children, sizes.node(1)]));
assert.equal(grown.summary, 13);

// The diff does not read the nodes that the two trees share
assert.deepEqual(diffTree(folder, edited).map(({ kind, place }) => [kind, pathOf(place)]), [["value", [0, 1]]]);
```

The summary joins the value of a node and then its children in order. A height is not such a summary, so use `foldTree` for it. An edit joins the summaries of all the children of each parent again.

### The diff

`diffTree(before, after)` gives the changes between two trees. Each change has a `kind` and a `place`, and `pathOf(change.place)` is its path.

- `"value"`: the value of a node changed. The field `before` has the old node.
- `"added"`: the new tree has one more tree at this path.
- `"removed"`: the old tree has one more tree at this path.

The diff compares the children by their index. Thus a new first child gives changes for the children after it too. The third argument is the equality of two values.

## The rows of a table

A table is a list of records, and each record is a row. These functions read any iterable of rows, give a new list and change no row. Equal rows stay, as in a list.

| Function | Result |
| --- | --- |
| `selectRows(rows, keep)` | the rows that pass a test, in their order |
| `projectRows(rows, fields)` | each row with only some of its fields |
| `joinRows(left, right, on, pair)` | one result of `pair` for each pair of rows with equal keys |
| `groupRows(rows, key)` | the rows of each key, as a list of groups |
| `groupTotals(rows, key, monoid, f)` | the fold of each group, with no list of its rows |
| `sortRows(rows, ...by)` | the rows in the order of one key or more |

```ts
import assert from "node:assert/strict";
import { countMonoid, groupRows, groupTotals, joinRows, projectRows, selectRows, sortRows } from "@mark1russell7/collections/structure";

const orders = [
  { city: "Rome", drink: "tea", cups: 2 },
  { city: "Oslo", drink: "milk", cups: 1 },
  { city: "Rome", drink: "milk", cups: 3 },
];
const cities = [{ name: "Rome", country: "Italy" }, { name: "Lima", country: "Peru" }];

assert.deepEqual(projectRows(selectRows(orders, ({ cups }) => cups > 1), ["drink"]), [{ drink: "tea" }, { drink: "milk" }]);
assert.deepEqual(
  sortRows(orders, { key: ({ city }) => city }, { key: ({ cups }) => cups, descending: true }).map(({ cups }) => cups),
  [1, 3, 2],
);

const on = { left: (order: { city: string }) => order.city, right: (city: { name: string }) => city.name };
assert.deepEqual(joinRows(orders, cities, on, ({ cups }, { country }) => [country, cups]), [["Italy", 2], ["Italy", 3]]);
assert.equal(joinRows(orders, cities, { ...on, kind: "full" }, (order, city) => [order?.city, city?.name]).length, 4);

assert.deepEqual(groupRows(orders, ({ city }) => city).map(({ key, rows }) => [key, rows.length]), [["Rome", 2], ["Oslo", 1]]);
assert.deepEqual(groupTotals(orders, ({ city }) => city, countMonoid, ({ cups }) => cups), [{ key: "Rome", total: 5 }, { key: "Oslo", total: 1 }]);
```

### The keys of the rows

A key is one value, or a list of values for a key over some fields: `groupRows(rows, (row) => [row.city, row.drink])`. Two keys are equal when their values are equal as in a native `Map`. Thus `1` and `"1"` are two keys.

- In a join, a key with `null` or `undefined` matches no row. In a group, such a key makes a group.
- In a sort, `null` and `undefined` come last in the two directions.
- A join with the key `[]` on each side gives each pair of the two tables.

The field `kind` of a join tells which rows with no match stay: `inner`, `left`, `right` or `full`. The function `pair` gets `undefined` in place of the absent row.

### The laws of the rows

- Two selects are one select with the two tests. Two projects are one project to the common fields.
- A select, a project, and a join with a fixed right table keep the append of two tables.
- An inner join gives the same pairs when the two sides change places.
- The groups together have the rows of the table, each row one time.
- With a join that commutes, the join of the totals of all the groups is the `foldMap` of the table.
- A sort is stable, and a second sort with the same keys changes nothing.

Each operation reads a row a fixed number of times. Only the sort does more work for each row, by the logarithm of the count.

## The structures as data

The names in capital letters describe the same operations as plain data. Each structure names its carrier, its operations and the laws that it claims. The items are texts, which stand for items of any type. A tool that knows the form can test each law, and `TYPES` gives it the list of all the types.

| Type | Domain | Codec | Structures | Maps |
| --- | --- | --- | --- | --- |
| list | `LISTS` | `LIST_JSON` | `LIST_JOIN`, `LIST_MONAD` | `LIST_LENGTH` to `COUNT_ADD`, `LIST_TO_BAG`, `LIST_TO_HASH_SET`, `LIST_TO_TREE_SET` |
| object | `OBJECTS` | `OBJECT_JSON` | `OBJECT_MERGE`, `OBJECT_VALUES`, `PAIR_JOIN` over `PAIRS` | `PAIRS_TO_OBJECT`, `OBJECT_TO_PAIRS` |
| bag | `BAGS` | `BAG_JSON` | `BAG_JOIN`, `BAG_ITEMS` | `BAG_TO_HASH_SET`, `BAG_TO_TREE_SET` |
| `HashSet` | `HASH_SETS` | `HASH_SET_JSON` | `HASH_SET_LATTICE` of `HASH_SET_INTERSECTION` and `HASH_SET_UNION`, `HASH_SET_ITEMS` | |
| `TreeSet` | `TREE_SETS` | `TREE_SET_JSON` | `TREE_SET_LATTICE` of `TREE_SET_INTERSECTION` and `TREE_SET_UNION`, `TREE_SET_ITEMS` | |
| `RangeSet` | `RANGE_SETS` | `RANGE_SET_JSON` | `RANGE_SET_LATTICE` of `RANGE_SET_INTERSECTION` and `RANGE_SET_UNION` | |
| tree | `TREES` | `TREE_JSON` | `TREE_VALUES` | |
| list of trees | `FORESTS` | `FOREST_JSON` | `FOREST_JOIN` | `FOREST_TO_LIST` |

| rows | `ROWS` | `ROWS_JSON` | `ROWS_APPEND` | `ROWS_SELECT`, `ROWS_PROJECT`, `ROWS_JOIN`, `ROWS_TO_BAG` |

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
