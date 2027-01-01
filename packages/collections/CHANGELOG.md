# Changelog

## 0.14.0

### Minor Changes

- 06b8d20: The entry `./structure` has the operations of a table as a list of records: `selectRows`, `projectRows`, `joinRows`, `groupRows`, `groupTotals` and `sortRows`. A join is inner, left, right or full, and its time is linear in the rows and the results. `groupTotals` folds each group with a monoid. The data `ROWS`, `ROWS_JSON`, `ROWS_APPEND`, `ROWS_SELECT`, `ROWS_PROJECT`, `ROWS_JOIN` and `ROWS_TO_BAG` names the laws, and `TYPES` has the type `Rows`. MINOR: the new member of `TYPES` changes its tuple type, and this breaks the API before 1.0.0. Code that reads `TYPES` by its length or by each member type needs a change. Each other name is new.
- 7d286ef: The entry `./structure` has a tree with a value and a list of children at each node. `foldTree`, `mapTree`, `treePlaces`, `pathOf`, `treeAt`, `treeRows` and `treeOfRows` read it. `summedTrees` keeps a summary at each node, and an edit makes new nodes only from the edit to the root. `diffTree` gives the changed places of two trees. A tree with 100,000 levels causes no stack error.
  
  `TYPES` has two more members. It is an exact tuple, so its type changes: code that gives `TYPES` to a tuple of the old length does not compile. This break makes the version MINOR.

## 0.13.12

### Patch Changes

- f8b99c5: `pathSetReliability` calls `setsReliability` of `@mark1russell7/rigor-statistics` in place of its own factoring. The results, the importances and the steps are the same. The entry `./graph` now imports that one package. Past `maxSteps`, the function now also computes the ends of the interval when `interval` is not true, and then drops them. This work is bounded by the steps and the paths. PATCH: the public API and the results do not change.
- 2a96e94: `ttlMap`, `ttlCollection`, `TTLCache`, `lruMap` and `LRUCache`: the steps of a delete and a set do not grow with the size. Before, the same keys that left and came back made each later `set` slower, up to a walk over three times the live entries. The cause was the table of a native `Map`, which keeps deleted entries for some time. Since this change, the five layers share one map with a linked list in their order. A deleted key can stay in the memory for some time, at most one for each 16 live entries, and its value leaves at once. The interface does not change. One behavior changes: a `clear` of `LRUCache` in a loop over its `keys` or `entries` ends the loop, and the loop gave the cleared entries before. An entry takes at most 10 percent more memory. A delete of one key and a set of another key take more time in `TTLCache` and `LRUCache`.

## 0.13.11

### Patch Changes

- fcd1ef8: A `LinkedList` that is a long queue keeps the cost of a `push` and a `shift`. A removed node kept its links, so it held each later node in memory until V8 collected the old objects. With 100,000 elements, the heap grew by 50 to 70 MB, and some processes took approximately 4 times as long. Now a removed node has no links, and the heap grows by 17 MB. `pop`, `removeAt` and `remove` have the same repair. A loop that removes elements reads the same elements as before. While a loop over the list runs, the removed nodes keep their links. An iterator that starts and does not end counts as such a loop, so end it with `return()`.
  
  PATCH: a bug fix with no change to the public API.

## 0.13.10

### Patch Changes

- bc37c57: A new entry `./structure` gives one home for the join, the empty value, the map and the fold of a list, an object, a set and a bag. `foldMap` folds any iterable with a monoid. `objectMonoid` merges two objects with a join of their values, and the keys `__proto__` and `constructor` are safe. `setLattice` gives the union and the intersection of each set type, and `bagOf` counts the items of a list. `SummaryMonoid` is a second name of the `Monoid` of that entry, with the same fields. `TYPES` lists the structures as data, with the laws that each one claims.
  
  The range of `@mark1russell7/optional` starts at 1.4.0, because the new entry reads `isPlainObject` from it.

## 0.13.9

### Patch Changes

- e54603f: A take from `AsyncQueue` costs the same in a queue of any length. Before, `take`, `tryTake` and each hand-over to a waiting put or take moved all the entries that stayed. The queue uses the ring buffer of `ArrayDeque` now, and it gives a large storage back when it is empty. `close` also tells each waiting `waitTake` when the call of one of them withdraws that wait again. Before, it missed the next one.

## 0.13.8

### Patch Changes

- 9150f20: The main entry loads the log entry of `@mark1russell7/otel-ts` only when an event listener gives an error. Before, each program that imported one name of the main entry, for example `priorityQueue`, also got the log entry and the OpenTelemetry API: approximately 7 KB after gzip.
  
  The first log record of such an error now comes after `emit` returns, when the log entry is loaded. The next records come at once, as before. The content of a record does not change. A context manager that follows promises, as the one of Node.js does, keeps the trace of the caller in the first record.
  
  When the log entry does not load, the error of the listener is an unhandled rejection, so it is not lost.

## 0.13.7

### Patch Changes

- Release the files that the current dependencies build. The shipped files differed from npm at the same version, and no code of the package changed (a dependency or tool update).

## 0.13.6

### Patch Changes

- fd1bb17: `addAll` of the `bounded` layer over a set adds each new element. Before, it stopped at the first element that the set had.
  
  `readWriteLock` over a layer that calls its own methods holds its lock for the full call. Before, `addAll` over an evented or a bounded list gave its result before the elements were in the list. `setIfAbsent` over an evented map waited for its own lock and did not end.
  
  The tests have one register of the laws: each structure and each layer has one line, and a test fails when an export has no line. The mutation lane has a gate for each part.

## 0.13.5

### Patch Changes

- 90538a7: The entry `./graph` gets `directedCycles(nodes, successors)` and `cycleThrough(start, successors)`. They give a shortest way around for each component with a cycle, and for one node.
  `cycleThrough` reads only the nodes that the start reaches. The level is PATCH: before 1.0.0, a new export raises PATCH.
- 90538a7: `lruMemo(make, bound)` gives a pure function of one argument a memory of its results, in an `LRUCache` with a bound on the count or on the size.
  A result of `undefined` is kept, and a call that throws keeps nothing. The level is PATCH: before 1.0.0, a new export raises PATCH.

## 0.13.4

### Patch Changes

- ae7d7b7: `uniqueKeys(keys, { separator, first })` makes the keys of a list unique. The first item of a key keeps it, and each next item gets a suffix.
  A suffixed key is not the own key of a different item. The level is PATCH: before 1.0.0, a new export raises PATCH.

## 0.13.3

### Patch Changes

- 3ae847b: `partsOf(values, { count, bytes, bytesOf })` splits a list into parts, each under a limit of values, a limit of bytes, or the two. The order stays,
  and no split in this order has fewer parts. A value over the limit is alone in its part. The level is PATCH: before 1.0.0, a new export raises PATCH.

## 0.13.2

### Patch Changes

- 4045e3a: The fields of `StopOrder` and `AlternativePaths` have a text each. A tool that is made from the types of the package shows these texts to its user. The behaviour does not change.

## 0.13.1

### Patch Changes

- f2d233e: The declarations of the build mark each exported name with `export`, because the new version of the build tool prints them so. The API is the same.

## 0.13.0

### Minor Changes

- 2b499a1: Corrections that laws on each structure found.
  
  - `LinkedHashMap`, `TreeMap` and `TreeSet` throw when they change during an iteration, as `HashMap` and `ArrayList` do. Before, a loop that added a key could have no end.
  - `LinkedHashMap.putAll` and `TreeMap.putAll` accept an array of entries. Before, an array gave one entry with the key `undefined`.
  - A key with the value `undefined` is present for `setIfAbsent`, `computeIfAbsent`, `computeIfPresent`, `compute` and `merge` of `HashMap`.
  - `addAll`, `insertAll` and `removeAll` accept the collection itself as the argument. Before, an `addAll` of a linked list to itself had no end.
  - A list throws `RangeError` for an index that is not an integer. Before, `NaN` and `1.5` passed the check.
  - `zip` stops at the first iterable that ends, closes the other iterators, and gives nothing for no iterable. Before, a `zip` of no iterable had no end.
  
  **Migration:** copy the keys before a loop that changes the map, for example `for (const key of [...map.keys()])`.
  
  This is a MINOR before 1.0.0: the new throws change behavior that a caller can see.
- 2b499a1: One equality. `defaultEq` is SameValueZero, the equality of a native `Map` and `Set`: `===`, but `NaN` equals `NaN`. It is the default of each structure, so a list, a deque, a heap, a hash set and a hash map find `NaN`, and a second `NaN` is not a second key. `shallowEq` and `eqBy` compare the parts with `defaultEq`. `replaceEntry` and `deleteEntry` of a map below a layer also use it, so 0 equals -0 there, as without the layer.
  
  `deepEq` is the one deep equality. The entry `./testing` no longer exports `deepEqual`, and `same` compares with `deepEq`. Thus two dates of one time, two equal sets, and 0 and -0 are now the same. `{}` and `Object.create(null)` are now different.
  
  **Migration:** replace `deepEqual` of `./testing` with `deepEq` of the root entry. For the old default, give `eq: (a, b) => a === b`.
  
  This is a MINOR before 1.0.0: a removed export and a changed default are breaking changes.

### Patch Changes

- 2b499a1: `emptyList`, `emptyQueue` and `emptyMap` have their doc comments in the published types. The comments were on private constants, so an editor showed no text for the three functions. The README links to the new reference of each export.
  
  PATCH: a change of the docs. The API does not change.
- e9400ab: `LRUCache` and `lruCache` take options, with a bound on the sum of the sizes of the entries: `lruCache({ size: { max, of } })`. The function `of` measures an entry in the unit of `max`, for example bytes. The cache evicts the least recently used entries until a new entry is in the bound, and it does not keep an entry larger than the bound. `totalSize` gives the sum. `lruCache(capacity, onEvict)` works as before. This is a PATCH before 1.0.0: only new options and exports.

## 0.12.8

### Patch Changes

- 1de25d1: The entry `./graph` has four new functions. `componentHeights` gives the height of each strongly connected component, and `cyclicComponents` tells which components have a cycle. `reachableCompact` marks the nodes that a set of nodes reaches. `postorder` gives the nodes that a node reaches, deepest first. This is a PATCH before 1.0.0: only new exports.

## 0.12.7

### Patch Changes

- bd15d95: `emptyList`, `emptyQueue` and `emptyMap` have their doc comments in the published types. The comments were on private constants, so an editor showed no text for the three functions. The README links to the new reference of each export.
  
  PATCH: a change of the docs. The API does not change.

## 0.12.6

### Patch Changes

- 9166627: The error of an event listener goes to a log record of OpenTelemetry, not to `console.error`.
  
  - `Emitter.emit` catches the error of a listener as before, and the next listeners still get the event.
  - The record comes from `diagnostics("@mark1russell7/collections")` of `@mark1russell7/otel-ts/log`. Its severity is ERROR, and its attributes have the exception type and message and `collections.event`.
  - With no logger provider, the record goes nowhere. Before, each error wrote a line to stderr.
  
  PATCH: a diagnostic changes its sink. The API does not change.

## 0.12.5

### Patch Changes

- e48061a: `pathSetReliability` factors the paths on their shared parts before it expands an edge. PATCH: the value and the API do not change.
  
  - An edge in each path is a factor. Edges in the same paths are one edge in series.
  - Paths that are equal but for one edge of their own are one path, with those edges in parallel.
  - Groups of paths with no shared edge are in parallel. A product of two sets of paths gives the product of their values.
  - Else, a Shannon expansion on the edge of the most paths gives two smaller subproblems. Two equal subproblems are one subproblem.
  - A step is now one subproblem, or one comparison of two paths. Thus `steps` of a result is much smaller.
  - A stack of 36 paths took 10915 steps. Now it takes 10 steps.
  - A generated stack of 8000 path sets passed 50000000 steps. Now it fits the default budget of 1000000 steps.
  - The value can change in its last digit, because the sums have a different order.

## 0.12.4

### Patch Changes

- 6285842: The root entry has the new range set functions. A range set is a list of half-open integer ranges in a normal form. Its ranges are sorted and not empty, with a gap between each two. The set operations are `normalizeRanges`, `unionRanges`, `intersectRanges` and `subtractRanges`. The other functions are `addRange`, `removeRange`, `rangeLength`, `missingRanges` and `isIntegerRange`. `planChunks` gives the chunks that fill the gaps of a span, each in one cell of a grid. Thus a chunk after a cut has the same bounds as before the cut.
- f26f5ae: The entry `./graph` has the new function `stopOrder`: the order of the stops of a trip, with a window of time and a dwell at each stop. It is the travelling salesman problem with time windows. Up to 9 stops, the search is exact. Above 9 stops, a local search gives the order with a lower bound and the gap to it. A stop that no order fits goes to `dropped`. The function does not throw for it. Each visit gives its arrival, its begin, its departure and its slack.

## 0.12.3

### Patch Changes

- e21ec4d: `pathSetReliability` takes the new option `interval`. When the Shannon expansion passes `maxSteps`, the result is the new kind `interval` with a low end and a high end that hold the value, in place of the kind `budget`. Each state that the expansion did not expand counts the chance of its best path (low) and the noisy-or of its paths (high). More budget gives an interval that is not wider. Without the option, the result is as before.

## 0.12.2

### Patch Changes

- b12e569: `pathSetReliability` takes the edges in a better order, so a stack with shared parts takes fewer steps. PATCH: the value and the API do not change.
  
  - The Shannon expansion takes the edges of more paths first, then the edges of one path together. The order of the indices does not set it now.
  - A stack of 36 paths with interleaved indices took 1415387 steps, more than the default budget. Now it takes 10915 steps.
  - `steps` of a result can thus be smaller than before. The value can change in its last digit, because the sums have a different order.
  - The workflow Reliability rungs counts the steps for generated stacks of 80, 800 and 8000 paths, and keeps the record as an artifact.

## 0.12.1

An automated dependency update changes the shipped files, so this PATCH ships them.

## 0.12.0

The release train changes the range of `@mark1russell7/algebra` to a version outside the old range. The public types name @mark1russell7/algebra, so its new version outside the old range can change them.

### Breaking

- The range `^0.8.3` of `@mark1russell7/algebra` in `dependencies` does not hold `0.9.12`, so it changes.

## 0.11.6

The TTL checker does not keep a Node process alive. PATCH: a bug fix.

### Fixed

- `ttlMap`, `ttlCollection` and `TTLCache` unref the timer of their background checker again. Since algebra 0.9.0, the timers of `realClock` keep the process alive unless their owner unrefs them, so a cache that was not disposed stopped the exit of the process.

## 0.11.5

The entry `./graph` gets the antichain with the largest weight in a directed acyclic graph. PATCH: before 1.0.0 a new export raises PATCH.

### Added

- `maxWeightAntichain(nodes, successors, weight)` gives a set of nodes with no path between two of them and the largest sum of weights, and that sum. The default weight 1 gives the width of the graph.
- The result is exact, by the weighted theorem of Dilworth: a minimum flow with lower bounds, by Dinic, and its minimum cut.
- A weight that is not a whole number from 0 throws a `RangeError`. A cycle throws a `RangeError` that names its nodes.

## 0.11.4

The entry `./graph` gets the shortest path and alternative paths on a weighted directed graph. PATCH: before 1.0.0 a new export raises PATCH.

### Added

- `shortestPath(edges, from, to, { heuristic })` gives the path with the smallest cost, by Dijkstra on `PriorityQueue`. The option `heuristic` makes the search A*. The result is `path` (the nodes, the edge indices and the cost) or `none`.
- A weight that is not a finite number from 0 throws a `RangeError`. A tie keeps the path that the search found first, so the same edges always give the same path.
- `alternativePaths(edges, from, to, { count, mode, penalty, maxOverlap, maxRounds })` gives the shortest path and different paths after it. The mode `penalty` multiplies the weights of each found path. The mode `disjoint` removes its edges.
- Each alternative path has its true cost and its overlap with the first path.

## 0.11.3

The entry `./graph` gets three schedules of tasks with dependencies. PATCH: before 1.0.0 a new export raises PATCH.

### Added

- `criticalPath(tasks)` gives the earliest and the latest times of each task, its slack, a topological order and one critical path. The sum of the durations of the path is the length, with no rounding.
- `listSchedule(tasks, { resource, capacity, priority, release })` gives a list schedule on resources with a count of units. The default priority is the tail of a task. The schedule holds the bound of Graham on identical units.
- `periodSchedule(tasks, { resource, capacity, priority, release, gap, horizon })` gives a schedule by periods, with a capacity for each resource and period. It calls `capacity` in a fixed order, so a seeded stream of draws gives the same schedule each time.
- Two tasks with one id, a dependency that is not a task, or a cycle, give a problem (`duplicate`, `missing` or `cycle`) in place of a result.

### Docs

- A guide for the entry `./testing`: the contract checks, a rejected promise, `deepEqual` and `deepEq`, and a suite for each implementation. Its examples run as tests.

### Changed

- The test of the entry `./graph` follows each relative import, and it refuses a module that imports another package. The scheduler uses the heap of this package, `PriorityQueue`.

## 0.11.2

The entry `./graph` gets `twoTerminalReliability`, the exact chance that a signal gets from a source to a target. PATCH: before 1.0.0 a new export raises PATCH.

### Added

- `twoTerminalReliability(edges, source, target, ring, { hopCap, maxSteps })` gives the chance that a path of `hopCap` edges or fewer works. Each edge works alone, with its chance.
- The arithmetic is a parameter: an `OrderedRing` with `zero`, `one`, `add`, `sub`, `mul` and `compare`. `NUMBER_RING` uses floats. A ring of exact fractions gives an exact value.
- The result `exact` has the value, the best path and noisy-OR as bounds, the Birnbaum importance of each edge and the paths. The result is `bounds` or `partial` when the work passes `maxSteps`.
- `pathSetReliability(paths, chances, ring, { maxSteps })` gives the chance that one path or more of a given set works, with the importance of each edge.
- A step is one edge of the path search, one state of the expansion, or one comparison of two paths. Thus `maxSteps` holds the time.

## 0.11.1

A new export gives a readers-writer lock. PATCH: before 1.0.0 a new export raises PATCH.

### Added

- `rwLock()` and the types `RwLock`, `LockMode` and `LockOptions`. More than one `shared` hold can be in progress at the same time. An `exclusive` hold is alone.
- The requests get the lock in the order that they came. A shared request waits behind an exclusive request that came first. Thus shared requests cannot block an exclusive request forever.
- When the first requests of the queue are shared, the lock gives a hold to each of them, up to the first exclusive request.
- `acquire(mode, { signal })` gives the release of the hold. A second call of the release does nothing. `run(mode, task, { signal })` ends the hold when the task ends or throws.
- When the signal aborts while a request waits, the request leaves the queue, and its promise rejects with `signal.reason`. A signal that is already aborted rejects at once.

## 0.11.0

The release train changes the range of `@mark1russell7/rigor-statistics` to a version outside the old range. The public types name @mark1russell7/rigor-statistics, so its new version outside the old range can change them.

### Breaking

- The range `^0.1.25` of `@mark1russell7/rigor-statistics` in `dependencies` does not hold `0.2.0`, so it changes.

## 0.10.2

The entry `./graph` gets `minimumHittingSet`, an exact search of the lightest hitting set of a family of sets. PATCH: before 1.0.0 a new export raises PATCH.

### Added

- `minimumHittingSet(sets, { weight, maxSteps })` gives the hitting set with the smallest sum of weights. It is the vertex cover of a hypergraph.
- The result is `exact`, or `budget` with the best hitting set when the search passes `maxSteps`, or `none` when a set is empty.
- The types `HittingSet`, `HittingSetChoice` and `HittingSetOptions`.

## 0.10.1

The build tool `tsdown` 0.23.7 makes the files of the package. The API does not change. PATCH: a dependency update that changes the shipped files.

### Changed

- `tsdown` 0.23.7 and `vite` 8.3.7 replace 0.23.5 and 8.3.6. The JavaScript files and the type declarations of `build/` change. Their API is the same.

## 0.10.0

The breaking changes of the API review ship in one version, with the drop end of each front insert of `boundedList` (C21). MINOR: before 1.0.0 a breaking change raises MINOR.

### Added

- `ttlMap`, `ttlCollection`, `TTLCache` and `ttlCache` take a clock (D5): the option `clock`, or the fourth argument of the `TTLCache` constructor. The type is `Clock` of `@mark1russell7/algebra/clock`.
- The default clock reads `Date.now()`, as before, and its timers do not keep a Node.js process alive. A test gives `fakeClock()`, and the expiry times are then exact.
- The package depends on `@mark1russell7/algebra` (`^0.8.3`) for the clock. Its entry `./clock` imports no other module.

### Changed

- `defaultCompare` orders values by type first (C39): `null`, `undefined`, booleans, numbers, bigints, strings, dates, symbols, and then the other values. Before, it compared the text of two values of different types. That order was not transitive: `9 < 10`, `10 < "10z"` and `"10z" < 9`. A sort of values of mixed types gives a different order.
- `defaultCompare` gives -1 or 1 for `1` and `"1"`, and for two different objects with the same text. Before, it gave 0, so a `treeSet` held one of the two. Two objects with the same text keep the order of their first comparison.
- `defaultCompare` compares bigints by value. An object with no prototype compares by its tag, because `String` refuses it.
- `range` gives `start + i * step` at index `i` (C40). Before, it added `step` to the last number, so the error of a fraction grew: `range(0, 1, 0.1)` gave 11 numbers. It gives 10.
- `range` throws a `RangeError` for a `start`, an `end` or a `step` that is not finite, and for a list that is longer than an array. Before, `range(0, Infinity)` did not stop. A `step` of 0 throws a `RangeError`, with the same text.
- `nCopies` throws a `RangeError` when `n` is not a safe integer of 0 or more. Before, `nCopies(2.5, value)` gave 3 copies, `nCopies(NaN, value)` gave an empty list, and `nCopies(Infinity, value)` did not stop.
- Each layer proxy that adds a member has a `has` trap (C41). The operator `in` sees `on`, `capacity`, `isFull`, `remainingCapacity`, `dispose` and the key `removals`. `hasCapability` also reads the member through the layer, so it gives `true` for `on` of an evented layer.
- `eventedMap` gives its `set` event before a removal of the same key that the `set` caused (C41). A replay of the events then has the contents of the map. The removal of another key, for example an eviction, still comes before the `set` event.
- `boundedList` with `drop-oldest`: `insert(0, x)` and `insertAll(0, xs)` into a full list drop the last element, as `unshift(x)` does. Before, they dropped the first element. Each other index drops the first element, as before.

### Deprecated

- The options `keyEq` and `keyHash` of `hashMap` (D2). Use `eq` and `hash`, the names that `linkedHashMap` and `hashSet` take. When both are given, `eq` and `hash` win. Version 0.11.0 removes the old names. The member `keyEq` of each map does not change.
- `dropIndex` and `Point` of `order` (C12). Their home is `@mark1russell7/layout-contract` (0.6.2 or later), because a hit test on the screen is geometry. Its `dropIndex` gives the same index. Version 0.11.0 removes them.

### Removed

- The 13 names of `async/channels.ts` (C26): `Channel`, `SelectCase`, `select`, `timeout`, `ticker`, `pipeline`, `fanOut`, `fanIn`, `merge`, `buffered`, `unbuffered`, `channel` and `workerPool`. Version 0.9.1 deprecated them. Import each one from `@mark1russell7/service/channel` (service 0.6.6 or later). Service holds their tests.
- `reentrantSynchronized` (C28). It was not reentrant: each use made a new `Symbol`, so the check for the holder of the lock did not match. A nested use waited for the outer lock, and the two uses did not end. Use `synchronized`, and do not nest locked uses.
- The 70 names with the verdict "remove" of `docs/API-REVIEW.md` (D3). No file, test or doc of the repository used them:
  - the interfaces with no class: `Vector`, `CircularList`, `MultiMap`, `BiMap`, `WeakMapLike`, `BlockingQueue`, `TransferQueue` and `DelayQueue`;
  - the types `IsReadonly` and `ElementOf`, and the middleware types `SafeCollection`, `ElementType`, `Asyncify`, `WithCapability` and `CollectionBuilder`;
  - 12 traits, from `Sized` to `Disposable`. The `Disposable` of the language with `Symbol.dispose` is no longer hidden;
  - 24 policy types and their default values, with `RetryPolicy` and `DEFAULT_RETRY_POLICY`. Retries have a home: `@mark1russell7/service`;
  - `EventBatcher`, `AsyncEmitter`, `forwardEvent`, `onWhen` and `KEY_DIGITS`;
  - 14 names of `utils/helpers.ts`, from `checkBounds` to `stringHashCode`. `toArray` stays.
- The second names of one function (D4). Use the first name:
  - `unmodifiableList`, `unmodifiableMap` and `unmodifiableCollection`: use `readonlyList`, `readonlyMap` and `readonlyCollection`;
  - `mutableListOf` and `mutableMapOf`: use `listOf` and `mapOf`;
  - `toList` of an iterable: use `arrayList(iterable)`. The collector `collectToList` stays.
- `hasCapability`, `interceptMethods`, `blockMethods`, `delegate` and `enhanceMethod` stay. The guide to write a layer teaches them.
- The generic `safe()` (C29). It gave the collection with no change and added no property `safe`, so no caller depended on its result. Use `safeList`, `safeQueue`, `safeDeque` or `safeMap`.

### Fixed

- `boundedList`: `insert` and `insertAll` at an index that the base refuses dropped an element before the base threw. Now the base throws first, and the list does not change.
- `boundedList`, `boundedQueue` and `boundedDeque` bound each add method of their base (C42). Before, 23 add methods went past the capacity:
  - `addFirst`, `addLast`, `offer`, `offerFirst`, `offerLast` and `enqueue` of a `linkedList` under `boundedList`;
  - `push`, `addFirst`, `addLast`, `offerFirst` and `offerLast` of an `arrayDeque` or a `linkedList` under `boundedQueue`, and `unshift`, `insert` and `insertAll` of a `linkedList`;
  - `insert` and `insertAll` of a `linkedList` under `boundedDeque`.
- Each element of `addAll` of a bounded list goes through `add` of the top layer, as for a queue and a deque. So `eventedList` above `boundedList` gives an `add` event for each element of `addAll`. Before, it gave no event.
- `eventedDeque` gives an `addLast` event for `enqueue`. Before, it gave the event only when the base called `addLast` through the layer.

## 0.9.11

The entry `./graph` gets a search of the strongly connected components (C43). PATCH: a new feature before 1.0.0, with no change of the old names.

### Added

- `stronglyConnectedComponents(nodes, successors)` gives the components of a directed graph, the deepest component first.
- `strongComponentsCompact(n, start, targets)` is the same search on a compact graph. It also gives the component of each node.
- Both functions use the algorithm of Tarjan with their own stack, so a chain of 100000 nodes does not overflow.

## 0.9.10

The helpers of `core/middleware.ts` get tests (C10). The tests found one fault. PATCH: a fix with no change of the API.

### Fixed

- `delegate` ran a getter of the target with the proxy as `this`, so the getter read the keys of the wrapper. A method of the target read the target. In this version, a getter also reads the target.

### Added

- Tests of `hasCapability`, `interceptMethods`, `blockMethods`, `delegate`, `enhanceMethod` and `CollectionBuilder`.

## 0.9.9

The emitters of `core/events.ts` and the listeners of the storage get tests (C10). The tests found one fault. PATCH: a fix with no change of the API.

### Fixed

- After `off(event)` of `Emitter` or `AsyncEmitter`, an unsubscribe from before the `off` removed the new listeners of the event. In this version, the unsubscribe removes only its own listener.

### Added

- A model test of `Emitter`: each sequence of `on`, `once`, unsubscribe, `off` and `emit` agrees with a model of the subscriptions.
- Tests of `AsyncEmitter`, `EventBatcher`, `forwardEvent`, `onWhen`, `createEmitter`, `StorageListeners` and `reportListenerError`.

## 0.9.8

The evented layers give an event for each element of a bulk change, so a replay of the events gives the contents (C24). PATCH: a fix, and new event keys that keep the old events.

### Fixed

- `eventedList` gave no event for `addAll`, `insertAll`, `removeAll`, `retainAll` and `removeRange`. With this version, each element gives an `add` or a `remove` event. The index of a `remove` is the place of the element at the time of the event.
- `eventedQueue`, `eventedDeque` and `evented` gave no event for `addAll`, `removeAll` and `retainAll`. `remove` of a queue or a deque and `pollOrUndefined` also gave no event.
- `eventedMap` gave no event for `setIfAbsent`, `replace`, `computeIfAbsent`, `computeIfPresent`, `compute`, `merge` and `putAll` on a base that writes its storage directly. In this version, these methods use the `set` and `delete` of the layer.
- `evented` gives `remove` for `pollFirst` and `pollLast` of a sorted set. `eventedMap` gives `delete` for `pollFirstEntry` and `pollLastEntry`.
- The layer adds the elements of `addAll` and `insertAll` one at a time. Thus a `bounded` layer below drops or refuses each element with the rules of a single add.

### Added

- The event `remove` of `QueueEvents` (`{ value }`) and of `DequeEvents` (`{ value, index }`).
- The replay law of `src/contracts/removals.test.ts` has the bulk methods as steps, and a new law for `eventedMap` over `hashMap`, `lruMap` and `boundedMap` with each policy.

## 0.9.7

`readWriteLock` lets `for of` and the iterators work (C32). PATCH: a fix with no change to the public API.

### Fixed

- A loop with `for of` over a view of `readWriteLock` works. Before, the lock made `Symbol.iterator` async, so the loop threw `is not iterable`. A method with a symbol key stays synchronous.
- `keys`, `values`, `entries` and `descendingIterator` give a promise of a copy. The lock reads the copy, so a write after the read does not change it. Before, the iteration started after the lock released the read.
- `descendingIterator` is a read. Before, it took the lock of a write.

## 0.9.6

The comparators keep the laws of an order for each pair (C38). PATCH: a fix with no change to the public API. Each pair that changes gave a wrong order before.

### Fixed

- `numberCompare` gives 0 for two equal infinities. Before, it gave `NaN`, so a `treeMap` with this comparator held `Infinity` two times, `has` gave `false` and `get` threw. It gives -1, 0 or 1.
- `dateCompare` and `defaultCompare` give 0 for two invalid dates, and an invalid date comes first. Before, they gave `NaN`.
- `defaultCompare` puts `null` before `undefined`. Before, `defaultCompare(null, undefined)` and `defaultCompare(undefined, null)` both gave -1.
- `compare.test.ts` examines the laws of each comparator with `fast-check`. Each pair gives a number, and a value and itself give 0. A swap gives the opposite sign, and the order is transitive.

## 0.9.5

`AsyncQueue` examines its capacity, and each of its errors has one text (C36). PATCH: a fix with no change to the public API. Each capacity that it refuses gave a wrong result before.

### Fixed

- `asyncQueue` and `new AsyncQueue` throw a `RangeError` for a capacity that is not a whole number of 0 or more, or `Infinity`. Before, a capacity of -1 gave a `remainingCapacity` of -1, and 1.5 gave 0.5. With `NaN`, `isFull` was false, but each `put` waited with no end.
- A put on a closed queue gives `Queue is closed`, also when `close` rejects a waiting put. Before, a waiting put got `Queue closed`.
- A take, a peek or a `waitTake` on a closed and empty queue gives `Queue is closed and empty`, also when `close` rejects a waiting call. Before, a waiting call got `Queue closed and empty`.
- The channels of `channels.ts` use `AsyncQueue`, so `channel(-1)` also throws a `RangeError`.

## 0.9.4

A new export bounds the tasks that run at the same time. PATCH: before 1.0.0 a new export raises PATCH.

### Added

- `semaphore(permits)` and the type `Semaphore`. At most `permits` tasks hold a permit. The waiting callers get the permits in the order that they came. A second call of one release does nothing. `run` gives the permit back when the task ends or throws.

## 0.9.3

The summary tree is also a set of plain functions, so a bundler keeps only the functions that a program calls (C35). PATCH: before 1.0.0 a feature raises PATCH, and the class keeps its API.

### Added

- The entry `@mark1russell7/collections/summary-tree` gives the summary tree as plain functions over a plain record `{ spec, root }`: `of`, `at`, `locate`, `search`, `set`, `splice`, `insert`, `remove`, `slice`, `concat`, `split`, `splitAt` and the others. The rope of typeset (the functions `of`, `at`, `locate`, `set`, `splice`, `slice`, `concat` and `insert`) weighs 1842 gzip bytes in a bundle. With the class, it weighs 2551.
- `SummaryTree` wraps the same functions. Its new field `record` and its new function `fromRecord` move a tree between the two forms without a copy.
- The types `SummaryTreeRecord` and `SummaryNode`.
- `bundle-weight.test.ts` bundles a small program of each entry with esbuild. A case fails when its gzip bytes pass the measured weight plus 10 percent. An import of each entry that uses nothing adds no byte.

## 0.9.2

The s20 audit found four faults of the set operations and of `readonly`. This version corrects them. PATCH: a fix with no change to the public API.

### Fixed

- `HashSet`: `clone`, `union`, `intersection`, `difference`, `symmetricDifference` and `isSubsetOf` keep the custom hash of the set. Before, the inner sets used `defaultHash`, so they did not find an equal element.
- `HashSet`: `intersection`, `symmetricDifference` and `retainAll` read the other iterable one time. Before, `intersection` of a generator gave an empty set.
- `TreeSet`: `retainAll`, `intersection`, `difference`, `symmetricDifference` and `isSubsetOf` compare with the comparator of the set. Before, they used a native `Set`, which compares with `===`.
- `readonly`: a view of an `lruCache` blocks `deleteWhere`. Before, `deleteWhere` emptied the cache through the view.

## 0.9.1

The channels moved to `@mark1russell7/service/channel`, in service 0.6.6. PATCH: before 1.0.0 a feature raises PATCH, and a deprecation changes no behavior.

### Deprecated

- The 13 names of `async/channels.ts`: `Channel`, `SelectCase`, `select`, `timeout`, `ticker`, `pipeline`, `fanOut`, `fanIn`, `merge`, `buffered`, `unbuffered`, `channel` and `workerPool`. Import each one from `@mark1russell7/service/channel`. The next MINOR version removes them from collections.
- Collections does not re-export the channels of service, and it does not depend on service. Service depends on collections for `asyncQueue`.

## 0.9.0

A layer above a removing layer now sees its removals (C23). The tests of the removal channel found six more faults. This version corrects them. MINOR: new exports, and before 1.0.0 a change of behavior raises MINOR. An evented layer above a layer that refuses an element no longer emits an event for it.

### Added

- The removal channel: `removals`, `removalsOf`, `removalSource` and the types `RemovalReason`, `MapRemoval`, `ElementRemoval`, `RemovalChannel` and `RemovalSource`. The bounded layers, `lruMap`, `ttlMap` and `ttlCollection` send each removal that they make by themselves. Each other layer forwards the channel.
- The events `delete` of `eventedMap`, `remove` of `eventedList` and `evented`, `dequeue` of `eventedQueue`, and `removeFirst` and `removeLast` of `eventedDeque` occur for each removal below. They have the field `reason`: `"drop"`, `"evict"` or `"expire"`.

### Changed

- The evented layers emit no `add`, `enqueue`, `addFirst`, `addLast` or `set` event for an element that a layer below refused (the policies `reject` and `drop-newest`).

### Fixed

- `boundedMap` over a removing layer: its order kept the removed keys, so a drop removed nothing and the size passed the capacity. Now the channel takes the key out of the order, and a drop skips a key that is gone.
- `ttlMap` over `lruMap`: `onExpire` occurred for an entry that `lruMap` evicted. `ttlCollection` over a bounded list did the same for a dropped element.
- `lruMap` over `ttlMap`: the layer kept the node of each expired entry until a scan. Now it forgets the node at the expiry, so a set costs one call of `has` of the base when entries expire as fast as they come.
- `eventedList`: `insert` into a full `drop-oldest` list emitted the index of the caller. The bounded layer put the element one place lower, and now the event has that index.
- `eventedList`: `pop` emitted no index. Now its `remove` event has the index of the last element.
- `eventedDeque`: `push` emitted `addFirst`, but `push` of a deque adds at the end. Now it emits `addLast`.

## 0.8.0

Model tests of the bounded, LRU and TTL layers, and of stacks of layers, found six faults. This version corrects them. MINOR: before 1.0.0 a change of behavior raises MINOR. A front insert into a full `drop-oldest` deque now drops the last element.

### Changed

- `boundedDeque` with `drop-oldest`: `addFirst` and `offerFirst` into a full deque drop the last element, at the end opposite to the insert. Before, they dropped the first element, which is the new element's neighbor.
- `ttlMap`: each access first removes the expired entries. `getOrUndefined`, `size`, `isEmpty` and the iteration show only live entries. Before, they showed expired entries until the background check.
- `ttlMap`: `get` of an expired key throws the error of the base map for a missing key, not "Key expired".
- `ttlMap`: the iteration (`entries`, `keys`, `values`, `forEach` and `for of`) gives the entries that are live when it starts. A removal while it operates does not make the base iterator throw.

### Fixed

- `boundedQueue` and `boundedDeque`: `addAll` applies the policy to each element, and stops at the first element that the queue refuses. The elements before it stay.
- `ttlMap`: a lazy removal in `get` or `has` did not start `onExpire`. Now `onExpire` occurs one time for each expired entry, in the order of expiry.
- `ttlMap`: a new `set` of a key starts its time again and puts the key at the end of the order of expiry.
- `lruMap`: a `set` of a new key into a full map read each entry with `has` of the base, so it cost O(capacity). Now it costs amortized O(1): the layer looks for stale entries only at twice the capacity.

## 0.7.2

`take` reads no element after the last element that it gives. PATCH: a fix with no change to the public API.

### Fixed

- `take(source, n)` read one more element of `source` than it gave, and `take(source, 0)` read one element. A source with side effects did one step too many. Now `take` stops after the n-th element.

## 0.7.1

A readonly view blocks each change of the structures of this package. PATCH: a fix with no change to the public API.

### Fixed

- A readonly view of `arrayDeque`, `priorityQueue` or `linkedList` did not block `pollOrUndefined`. The method removed an element of the base. It now throws the readonly error.
- A readonly view did not block the internal changes of the structures, for example `unlinkNode` of `linkedList` and `heapify` of `priorityQueue`. TypeScript marks them private, but a call at run time reached them. The view now blocks them.
- A new test puts each method of each structure in the reads or in the blocked names. A new method fails the test until one of the two lists has its name.

## 0.7.0

`Optional` and `Result` come from `@mark1russell7/optional` 1.2.0, and collections has no copy of them. MINOR: before 1.0.0 a breaking change raises MINOR. The exports `Option`, `Some`, `None`, `Ok`, `Err` and their functions are removed, and the shape of the values changes from `_tag` to `tag`.

### Changed

- The safe middleware (`safeList`, `safeQueue`, `safeDeque`, `safeMap`) gives the values of `@mark1russell7/optional`. A present value is `{ tag: "some", value }`, and an absent value is `{ tag: "none" }`. A `Result` is `{ tag: "ok", value }` or `{ tag: "err", error }`.
- `@mark1russell7/optional` is a new dependency. It has no dependencies.

### Removed

The module `core/effects` is removed. Import its replacements from `@mark1russell7/optional`:

| Removed | Replacement |
| --- | --- |
| `Option`, `Some(v)`, `None` | `Optional`, `some(v)`, `none` |
| `Ok(v)`, `Err(e)` | `ok(v)`, `err(e)` |
| `isSome`, `isNone`, `isOk`, `isErr` | the same names |
| `getOrElse`, `getOrElseResult` | `getOr`, `getOkOr` |
| `mapOption`, `flatMapOption`, `mapError` | `map`, `flatMap`, `mapErr` |
| `mapResult`, `flatMapResult`, `tryCatch`, `tryCatchAsync` | the same names |
| `optionToResult`, `resultToOption` | `fromOptional`, `toOptional` |
| `toNullable`, `fromNullable` | `unwrap`, `fromNullable` |
| `unwrap`, `unwrapResult` | no replacement: `unwrap` of optional gives `undefined` for `none` and does not throw |
| the method `match` of `Ok` and `Err` | `isOk` and `isErr` |
| `sequence`, `sequenceResults`, `AsyncOption`, `AsyncResult`, `mapAsyncOption`, `mapAsyncResult` | no replacement |

### Fixed

- `hashMap.get` threw "Key not found" for a key whose value is `undefined`, and `getOrDefault` gave the default for it. Now the node of the key tells if the key is present, as in `linkedHashMap` and `treeMap`. A new law of the map contract found the bug. It runs on all maps.
- Thus `safeMap().safe.get` threw for such a key. Now it gives `some(undefined)`.

## 0.6.0

`executeDAG` does not start a node whose dependency failed. MINOR: before 1.0.0 a breaking change raises MINOR. With `failFast: false`, such a node now gets a skipped result.

### Added

- The option `skipDependents` of `executeDAG`. The default is true. Give false to start each node, as before.
- `NodeResult.skipped` is true for a node that did not start. Its error names the dependencies that failed or were skipped.
- `DAGResult.skippedNodes` has the ids of the skipped nodes. `failedNodes` has only the nodes whose processor failed.

### Changed

- With `failFast: false`, `executeDAG` started each node of each level, also when a dependency of the node failed. So a node used the work of a failed node. Now the node does not start.

## 0.5.0

The LRU and bounded layers check their capacity, and `LRUCache` gets `deleteWhere`. MINOR: before 1.0.0 a breaking change raises MINOR. A capacity that is not a positive whole number now throws.

### Added

- `LRUCache.deleteWhere(matches)` deletes each entry for which `matches` gives true, and gives their number. It is not a use, and it does not start `onEvict`.

### Changed

- `LRUCache`, `lruCache`, `lruMap`, `boundedList`, `boundedQueue`, `boundedDeque` and `boundedMap` throw `RangeError` when the capacity is not a positive whole number.

### Fixed

- A capacity of `NaN` made these structures grow without a limit, because the comparison `size >= capacity` was always false.

## 0.4.0

The entry `./layers` holds one fold for a stack of layers, and `compose` keeps the type of each layer. MINOR: before 1.0.0 a breaking change raises MINOR. A call of `compose` with an explicit type argument no longer compiles.

### Added

- The new entry `@mark1russell7/collections/layers` gives `compose`, `Layer`, `Chain`, `Composed`, `Stacked`, `InnerOf`, `OuterOf` and `Outers`. The entry has no imports, and it does no work at load.
- Tests hold the 4 laws of the fold. A test holds the rule that a collection layer keeps each capability of the layers under it.

### Changed

- `compose` and `bundle` now check each neighbor pair, and a test compiles a chain of 100 layers. They stopped at 5 layers and then gave `any`.
- The result of `compose` now has the type of each layer. It had only the type of the outermost layer, so `on` and `dispose` were compile errors under another layer.
- `bundle` is now the same function as `compose`.

### Fixed

- The doc examples of `compose` did not compile, because the layers had no type arguments.

## 0.3.0

`defaultHash` now agrees with `deepEq`: two equal values have one hash. MINOR: before 1.0.0 a change of behavior that a caller can see raises MINOR.

### Changed

- The hash of each object changes, so the order of a hash map or a hash set with object keys changes. The hash of a primitive does not change.
- The hash reads 16 levels of an object. Two values that differ only below that depth have one hash.

### Fixed

- The hash of an object came from `JSON.stringify`, so equal values had different hashes when their keys had another order, and a `Map` or a `Set` of any content hashed as `{}`. A hash map then did not find an equal key, or all such keys shared one bucket.
- A dense graph made a very long string, and it failed with `RangeError` after about 90 seconds in one local run. It now ends.

## 0.2.0

`deepEq` now has a stated meaning, and it is an equivalence. Its doc comment gives each rule. MINOR: before 1.0.0 a change of behavior that a caller can see raises MINOR.

### Changed

- `deepEq(NaN, NaN)` is now true. Leaves compare by SameValueZero.
- Two objects with different prototypes are now different, also with the same keys. An example is `{}` and `Object.create(null)`.
- Own enumerable symbol keys now count.

### Fixed

- Two different `Date`, `RegExp`, `Map`, `Set`, `Error` or boxed values compared equal, because they have no enumerable keys. They now compare by value. Typed arrays, `ArrayBuffer` and `DataView` compare by their elements or bytes.
- `Promise`, `WeakMap`, `WeakSet` and `WeakRef` compared equal for the same reason. They now compare by identity.
- A cyclic value threw `RangeError`. The comparison now ends, and a shared part costs one visit.
- A key that is own and not enumerable in `b` made the relation asymmetric. Only enumerable keys count now.

## 0.1.0

This release is the first release of the package. The code comes from `@procedures/collections` and `@procedures/dag`, which now use this package.

### Added

- The lists, sets, maps, queues, the summary tree, the behaviors, the channels, the lazy operations and the ranks of a list.
- The entry `./dag`: levels, topological order, a run with a limit of concurrency and filters.
- The entry `./graph`: `hubBreadthFirstOrder`.
- The entry `./testing`: the checks of a contract suite.
