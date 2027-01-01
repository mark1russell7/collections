# The review of the public API (C12)

This review gives a verdict for each name of the public API of `@mark1russell7/collections`. It reviews `main` at 0.7.0, on 2026-11-07. The five entries have 360 names. The pull requests #30 to #34 add only the eight names of the removals (C23), and this review has them too.

A test (`src/api-review.test.ts`) compares this file with `test/api/public-api.txt`. Each name of the API report must be in a table of this file. Thus a new export also needs a verdict.

## The verdicts

| Verdict | What it means | Names |
|---|---|---|
| keep | The name stays as it is. | 313 |
| change | The name stays, but its API changes. Mark decides each change (D1 to D6). | 23 |
| remove | The name leaves the public API. No other file, test or doc of the repository uses it. The code stays only where a kept name uses it. Version 0.10.0 removes them (D3, C28, C29), and version 0.13.0 removes `deepEqual`. | 73 |
| move | The name goes to its home in the map. Collections keeps the name with a deprecation for one MINOR version. | 21 |
| ask | The map had no home for the area. The maintainer named the homes on 2026-11-07 (S1 and S2). | 0 |

The counts are of the 360 names of `main`. The eight names of the removals have their own table at the end.

## The facts that the verdicts use

- A script counted, for each name, the other source files, the tests and the Markdown files that use it. 182 of the 360 names have no use, test or doc.
- Two packages of client use collections: `@procedures/collections` (`client-collections`) and `@procedures/dag` (`client-dag`). `@procedures/client` imports `compose` and `Layer` of `./layers`.
- `@procedures/collections` re-exports each name of the root entry, except the three storage names, which it uses. So each removal also removes a name of `@procedures/collections`. Its next update to collections is a MINOR version (before 1.0).
- Client pins `^0.5.0`. Before 1.0, this range takes only 0.5.x. So no change of this review reaches client until client updates.
- typeset uses `SummaryTree` (T2b).

## The root entry `.`

### The implementations

| Names | Verdict | Reason |
|---|---|---|
| `arrayList`, `ArrayList`, `ArrayListOptions`, `arrayDeque`, `ArrayDeque`, `ArrayDequeOptions`, `treeMap`, `TreeMap`, `TreeMapOptions`, `treeSet`, `TreeSet`, `TreeSetOptions`, `linkedList`, `LinkedList`, `LinkedListOptions`, `priorityQueue`, `PriorityQueue`, `PriorityQueueOptions` | keep | The contracts of C10 test each implementation against a model. |
| `hashMap`, `HashMap`, `HashMapOptions`, `linkedHashMap`, `LinkedHashMap`, `LinkedHashMapOptions`, `hashSet`, `HashSet`, `HashSetOptions` | change | `HashMapOptions` had `keyEq` and `keyHash`. The other two have `eq` and `hash`. Decision D2 picks one set. Version 0.10.0 gives `hashMap` the names `eq` and `hash`, and version 0.11.0 removes the old names. |
| `SummaryTree`, `summaryTree`, `SummaryLocation`, `SummaryMonoid`, `SummarySearch`, `SummarySpec` | keep | typeset uses the summary tree for line breaking. |

### The interfaces

| Names | Verdict | Reason |
|---|---|---|
| `ReadonlyCollection`, `Collection`, `Readonly`, `RandomAccess`, `Stack`, `Entry`, `ReadonlyMapLike`, `MapLike`, `SortedMap`, `NavigableMap`, `ReadonlySet`, `Set`, `SortedSet`, `NavigableSet`, `ReadonlyQueue`, `Queue`, `Deque`, `IPriorityQueue`, `IAsyncQueue` | keep | An implementation or a behavior of the package uses each interface. |
| `ReadonlyList`, `List` | keep | The doc of `subList` told a view, but the code gave a copy (C13). D1 keeps the copy, and the list test examines it. |
| `Vector`, `CircularList`, `MultiMap`, `BiMap`, `WeakMapLike`, `BlockingQueue`, `TransferQueue`, `DelayQueue` | remove | No class implements these interfaces. An interface with no implementation tells a feature that the package does not have. |
| `IsReadonly`, `ElementOf` | remove | No file uses these types. |

### The traits and the policies

| Names | Verdict | Reason |
|---|---|---|
| `Eq`, `Hash`, `Compare`, `Bounded` | keep | The implementations take these types. |
| `Sized`, `Clearable`, `Emptiable`, `Cloneable`, `ArrayConvertible`, `ReadonlyCollectionBase`, `MutableCollectionBase`, `EqualityProvider`, `HashProvider`, `ComparisonProvider`, `Freezable` | remove | No file uses these traits. |
| `Disposable` | remove | No file uses it. The language has a `Disposable` type with `Symbol.dispose`, and this export hides it. |
| `OverflowPolicy`, `OverflowContext`, `OverflowHandler` | keep | `bounded` uses them. |
| `UnderflowPolicy`, `UnderflowContext`, `UnderflowHandler`, `EvictionPolicy`, `EvictionMetadata`, `EvictionCandidate`, `EvictionSelector`, `ConflictResolutionPolicy`, `MergeFunction`, `CompactionPolicy`, `GrowthPolicy`, `ValidationPolicy`, `ValidationContext`, `ValidationHandler` | remove | No behavior applies these policies. |
| `DEFAULT_OVERFLOW_POLICY`, `DEFAULT_UNDERFLOW_POLICY`, `DEFAULT_EVICTION_POLICY`, `DEFAULT_CONFLICT_POLICY`, `DEFAULT_GROWTH_POLICY`, `DEFAULT_VALIDATION_POLICY` | remove | No file reads these values. The default policy of `bounded` is the option value `throw`. |
| `RetryPolicy`, `RetryContext`, `RetryPredicate`, `DEFAULT_RETRY_POLICY` | remove | No file uses them. Retries and backoff have a home: `@mark1russell7/service`. A collection does not retry. |

### The layers and the events

| Names | Verdict | Reason |
|---|---|---|
| `compose`, `bundle`, `Middleware`, `Evented`, `Async`, `BoundedCollection` | keep | The behaviors and the layers guide use them. The root `compose` gives a collection, and `compose` of `./layers` gives a function. |
| `hasCapability`, `interceptMethods`, `blockMethods`, `delegate`, `enhanceMethod` | keep | The guide to write a layer (C13) teaches them, and a layer of your own uses them. The review gave "remove" before the guide existed. |
| `SafeCollection`, `ElementType`, `Asyncify`, `WithCapability`, `CollectionBuilder` | remove | No other file uses these helpers. |
| `Emitter`, `createEmitter`, `Listener`, `Unsubscribe`, `EventMap` | keep | `evented` uses the emitter. The maintainer made collections its home (S1): collections is the bottom layer, so each package can use it with no new dependency. |
| `EventBatcher`, `AsyncEmitter`, `forwardEvent`, `onWhen` | remove | No file uses them. |
| `StorageListeners`, `reportListenerError`, `ListenerErrorHandler` | keep | The memory storage of `@procedures/collections` uses them. |

### The keys of an order

| Names | Verdict | Reason |
|---|---|---|
| `keyBetween`, `keysBetween`, `keysForDrop`, `compareKeys`, `isValidKey`, `KeyCheckOptions`, `KeyedItem` | keep | These functions give the keys of an ordered list, and the tests examine them. |
| `KEY_DIGITS` | remove | No file reads it. The alphabet of the keys is a detail of the code. |
| `Point`, `dropIndex` | move | A point on the screen and the hit test of a drop are geometry. Their home is `@mark1russell7/layout-contract`. |
| `IntegerRange`, `RangeSet`, `isIntegerRange`, `normalizeRanges`, `unionRanges`, `intersectRanges`, `subtractRanges`, `addRange`, `removeRange`, `rangeLength`, `missingRanges`, `planChunks` | keep | The next release adds them. An uptime measure cuts deploy spans out of a window with them. An upload gets its missing chunks. |

### The behaviors

| Names | Verdict | Reason |
|---|---|---|
| `bounded`, `boundedList`, `boundedQueue`, `boundedDeque`, `boundedMap`, `BoundedOptions` | keep | The contracts of the behaviors test them. |
| `readonly`, `readonlyList`, `readonlyMap`, `readonlyQueue`, `readonlyCollection`, `ReadonlyOptions` | keep | `readonly` is the main entry of the behavior. |
| `unmodifiableList`, `unmodifiableMap`, `unmodifiableCollection` | change | Each one was an alias of a `readonly` function. Version 0.10.0 removes these aliases (D4). |
| `safeList`, `safeQueue`, `safeMap`, `safeDeque`, `SafeListOperations`, `SafeQueueOperations`, `SafeDequeOperations`, `SafeMapOperations` | keep | The tests examine each safe function. |
| `safe` | remove | The generic `safe()` gave the collection with no change and added no property `safe`. Version 0.10.0 removes it (C29). |
| `evented`, `eventedList`, `eventedQueue`, `eventedMap`, `eventedDeque`, `ListEvents`, `QueueEvents`, `DequeEvents`, `MapEvents`, `CollectionEvents` | keep | These names are the evented behavior. `eventedQueue` and `eventedDeque` have no test yet. |
| `synchronized`, `readWriteLock`, `synchronizedList`, `synchronizedMap`, `synchronizedCollection`, `synchronizedSet` | keep | These names are the lock behavior. Only `synchronized` and `readWriteLock` have tests. |
| `reentrantSynchronized` | remove | It is not reentrant. Each use makes a new `Symbol`, so a nested use waits for the outer lock (C28). |
| `lruMap`, `lruCache`, `LRUCache`, `LRUOptions`, `LRUCacheOptions`, `LRUSizeBound` | keep | The tests examine the LRU order. |
| `ttlMap`, `ttlCache`, `TTLCache`, `ttlCollection`, `TTLOptions` | change | `TTLCache` starts its own timer and reads `Date.now`. Decision D5 gives it a clock, so a test controls the time. |

### The async names

| Names | Verdict | Reason |
|---|---|---|
| `asyncQueue`, `AsyncQueue`, `AsyncQueueOptions`, `asSettled`, `Settled` | keep | The async contracts test them. |
| `channel`, `Channel`, `select`, `timeout`, `ticker`, `pipeline`, `fanOut`, `fanIn`, `merge`, `workerPool`, `buffered`, `unbuffered`, `SelectCase` | move | Channels, `select` and a worker pool are tools of concurrency. Their home is `@mark1russell7/service` (S2). There, `ticker` and `timeout` use its clock, so one fake clock tests each tool. Version 0.10.0 removes them from collections (C26). |

### The iterables and the collectors

| Names | Verdict | Reason |
|---|---|---|
| `map`, `filter`, `flatMap`, `flatten`, `take`, `skip`, `takeWhile`, `skipWhile`, `concat`, `zip`, `enumerate`, `chunk`, `window`, `partition`, `reduce`, `scan`, `sort`, `reverse`, `distinct`, `distinctConsecutive`, `tap`, `some`, `every`, `none`, `find`, `count`, `min`, `max`, `sum`, `toArray`, `toSet`, `iterToMap`, `pipe` | keep | The language has helpers on each iterator for `map`, `filter`, `take`, `flatMap`, `reduce`, `some`, `every`, `find` and `toArray`. These functions take each iterable, so D6 keeps them. |
| `average`, `averagingNumber`, `summarizingNumber` | change | A mean is statistics. Version 0.10.0 folds them with the running summary of `@mark1russell7/rigor-statistics` 0.1.25. The results keep their bits, and a NaN throws a `RangeError`. |
| `SummaryStatistics` | move | Its home is `@mark1russell7/rigor-statistics`, the home of counts, means and spreads. Its `RunningSummary` and `runningMean` replace it. Version 0.10.0 marks it `@deprecated`. |
| `collect`, `Collector`, `groupingBy`, `groupingByWith`, `partitioningBy`, `counting`, `summingNumber`, `minBy`, `maxBy`, `joining`, `mapping`, `filtering`, `flatMapping`, `reducing`, `reducingWith`, `teeing`, `first`, `last` | keep | The tests of the collectors examine them. |
| `collectToList`, `collectToArray`, `collectToSet`, `collectToMap` | keep | These names are the collectors of the four kinds. A collector is not a function of an iterable, so D4 keeps them. |

### The factories, the defaults and the helpers

| Names | Verdict | Reason |
|---|---|---|
| `range`, `toMap`, `listOf`, `mapOf`, `queueOf`, `emptyList`, `emptyMap`, `emptyQueue`, `singletonList`, `singletonMap`, `nCopies`, `rangeTo`, `groupBy`, `immutableListOf`, `immutableMapOf`, `buildList`, `buildMap` | keep | These names make collections. Only `range` and `toMap` have a use or a test. |
| `toList` | change | It was a second name of `arrayList` of an iterable. Version 0.10.0 removes it (D4). |
| `mutableListOf`, `mutableMapOf` | change | `mutableListOf` was the same function as `listOf`, and `mutableMapOf` was the same as `mapOf`. Version 0.10.0 removes them (D4). |
| `defaultEq`, `shallowEq`, `deepEq`, `eqBy`, `defaultHash`, `hashString`, `hashNumber`, `combineHashes`, `hashBy`, `defaultCompare`, `numberCompare`, `stringCompare`, `stringCompareIgnoreCase`, `dateCompare`, `booleanCompare`, `reversed`, `comparing`, `thenComparing`, `nullsFirst`, `nullsLast`, `comparingKey` | keep | The hash tables and the trees take these functions. These hashes are for tables, not for seeds, so collections is their home. |
| `checkBounds`, `checkInsertBounds`, `checkRangeBounds`, `findIndex`, `findLastIndex`, `arrayContains`, `arrayRemove`, `arrayRemoveAll`, `arrayIterator`, `reverseArrayIterator`, `requireNonNull`, `requireNonEmpty`, `clamp` | remove | No other module imports these helpers. The other uses of `findIndex` are the method of an array, and `summary-tree` has its own `clamp`. |
| `stringHashCode` | remove | It is a second string hash, with a different result from `hashString`. Two hashes of one string in one package is a risk. |

## The entry `./dag`

| Names | Verdict | Reason |
|---|---|---|
| `DAGNode`, `DependencyDAG`, `DAGExecutionOptions`, `NodeResult`, `DAGResult`, `NodeProcessor`, `buildLeveledDAG`, `getTopologicalOrder`, `visualizeDAG`, `executeDAG`, `executeDAGSequential`, `createProcessor`, `filterDAGFromRoot`, `getAncestors`, `getDescendants`, `createNode`, `buildNodeMap` | keep | `@procedures/dag` re-exports each name, and the DAG guide tests them. |

## The entry `./graph`

| Names | Verdict | Reason |
|---|---|---|
| `hubBreadthFirstOrder`, `WeightedEdge` | keep | `@procedures/dag` re-exports them, and the graph guide tests the order. |
| `stronglyConnectedComponents`, `strongComponentsCompact`, `StrongComponents` | keep | Version 0.9.11 adds them (C43). The search of the components of coeval moves to them. |
| `componentHeights`, `ComponentHeightsOptions`, `cyclicComponents`, `reachableCompact`, `postorder` | keep | Version 0.12.7 adds them. The graph functions of coeval that do not name its edges move to them. |
| `directedCycles`, `cycleThrough`, `DirectedCycle` | keep | The next release adds them. A tracker of tasks shows the way around of each cycle. `cyclicComponents` tells only that a component has a cycle. |
| `minimumHittingSet`, `HittingSet`, `HittingSetChoice`, `HittingSetOptions` | keep | Version 0.10.2 adds them. The coverage of the alert system counts its independent failure domains with them. |
| `twoTerminalReliability`, `pathSetReliability`, `NUMBER_RING`, `OrderedRing`, `PathSetReliability`, `ReliabilityEdge`, `ReliabilityOptions`, `ReliabilityPath`, `TwoTerminalReliability` | keep | Version 0.11.2 adds them. The relevance of the alert system is the reliability from an event to a person. |
| `PathSetReliabilityOptions` | keep | Version 0.12.3 adds it. The option `interval` gives bounds when the factoring passes its step budget, so a risk query has a result for a large stack. |
| `criticalPath`, `listSchedule`, `periodSchedule`, `CriticalPath`, `ListSchedule`, `ListScheduleOptions`, `PeriodSchedule`, `PeriodScheduleOptions`, `PeriodTask`, `ScheduledTask`, `ScheduleProblem`, `ScheduleTask`, `TaskTimes` | keep | Version 0.11.3 adds them. A roadmap model draws the end dates of its items with `periodSchedule`. |
| `shortestPath`, `alternativePaths`, `PathEdge`, `WeightedPath`, `ShortestPath`, `ShortestPathOptions`, `AlternativePath`, `AlternativePaths`, `AlternativePathsOptions` | keep | Version 0.11.4 adds them. A road graph gives its routes on the computer of its user, with no outside router. |
| `stopOrder`, `StopOrder`, `StopOrderInput`, `StopOrderOptions`, `StopVisit`, `StopWindow`, `STOP_ORDER_EXACT_LIMIT` | keep | Version 0.12.4 adds them. A trip planner gets the order of its stops in their open hours, with a certificate, on the computer of its user. |
| `maxWeightAntichain`, `Antichain` | keep | Version 0.11.5 adds them. The rule `runner-peak` of `@mark1russell7/conventions` can then give the peak count of runners of a workflow, in place of a sum. |

## The entry `./layers`

| Names | Verdict | Reason |
|---|---|---|
| `compose`, `Layer`, `InnerOf`, `OuterOf`, `Chain`, `Composed`, `Outers`, `Stacked` | keep | `@procedures/client` composes its middleware with these names, and the layers guide tests the four laws. |

## The entry `./testing`

| Names | Verdict | Reason |
|---|---|---|
| `ContractViolation`, `holds`, `rejects`, `same`, `show` | move | These checks go to `@mark1russell7/rigor-testkit` (C25). `rejects` goes first (rigor#114). A later MINOR version removes `./testing`, after client moves. |
| `deepEqual` | remove | It was a second deep equality with a different meaning. Version 0.13.0 removes it, and `same` compares with `deepEq` of the root entry. |

## The names of the removals (C23)

The pull request #31 adds these names to the root entry.

| Names | Verdict | Reason |
|---|---|---|
| `ElementRemoval`, `MapRemoval`, `RemovalChannel`, `RemovalReason`, `removals`, `removalsOf`, `removalSource`, `RemovalSource` | keep | Each behavior tells the reason of each removal, and the laws of C23 test them. |

## The summary tree as functions (C35)

Version 0.9.3 adds the entry `./summary-tree` and two types of the root entry.

| Names | Verdict | Reason |
|---|---|---|
| `of`, `size`, `isEmpty`, `summary`, `height`, `at`, `summaryOf`, `concat`, `splitAt`, `split`, `search`, `locate`, `slice`, `splice`, `insert`, `remove`, `set`, `append`, `prepend`, `leaves`, `toArray` | keep | A bundle keeps a class with all of its methods. The rope of typeset calls few functions, so it imports them from `./summary-tree`. `bundle-weight.test.ts` holds the weight. |
| `SummaryNode`, `SummaryTreeRecord` | keep | A tree of `./summary-tree` is a plain record of a spec and a root. `SummaryTree.record` gives the record of a class tree. |

## The semaphore (0.9.4)

`@procedures/client` adds this name.

| Names | Verdict | Reason |
|---|---|---|
| `semaphore`, `Semaphore` | keep | `@procedures/client` bounds the calls that run at the same time with it. The maintainer placed it here on 2026-11-07. |

## The readers-writer lock (0.11.1)

Version 0.11.1 adds these names to the root entry.

| Names | Verdict | Reason |
|---|---|---|
| `rwLock`, `RwLock`, `LockMode`, `LockOptions` | keep | A lock with shared and exclusive holds is an async tool, next to `semaphore`. The behavior `readWriteLock` can use it later. |

## Parts under a limit

The next release adds these names to the root entry.

| Names | Verdict | Reason |
|---|---|---|
| `partsOf`, `PartsLimit` | keep | A sender with a limit of bytes for each request splits its list with it. `chunk` has only a count of values. |

## Unique keys

The next release adds these names to the root entry.

| Names | Verdict | Reason |
|---|---|---|
| `uniqueKeys`, `UniqueKeysOptions` | keep | A renderer needs one key for each child of a list. `distinct` removes the repeated values, and this function keeps each one. |

## A function with a memory

The next release adds these names to the root entry.

| Names | Verdict | Reason |
|---|---|---|
| `lruMemo`, `LruMemo` | keep | A read of many records starts the same slow function of a text again. An `LRUCache` alone does not make a missing value. |

## The joins, maps and folds

The next release adds the entry `./structure`. The type `SummaryMonoid` is a second name of its `Monoid`.

| Names | Verdict | Reason |
|---|---|---|
| `foldMap`, `Semigroup`, `Monoid`, `Lattice` | keep | A fold of a list needs the same record as a summary tree. The three types are the plain form that other libraries of types have too. |
| `listMonoid`, `ListMonoid`, `listMonad`, `ListMonad`, `countMonoid` | keep | A caller that joins or maps a list of any kind has one function for it, with laws that tests hold. |
| `objectOf`, `pairsOf`, `valueAt`, `objectMonoid`, `last`, `mapValues`, `mapKeys`, `Table`, `Pair` | keep | A caller that merges two objects writes a loop of its own each time, and a loop with an assignment loses the key `__proto__`. |
| `OBJECTS`, `OBJECT_JSON`, `OBJECT_MERGE`, `OBJECT_VALUES`, `PAIRS`, `PAIR_JOIN`, `PAIRS_TO_OBJECT`, `OBJECT_TO_PAIRS` | keep | The structures of the object as data, with the loss of each map. |
| `Bag`, `bagOf`, `bagMonoid`, `mapBag` | keep | A bag is an object with counts, so its join is the merge with a sum. |
| `setLattice`, `unionMonoid`, `setOf`, `setOfBag`, `mapSet`, `rangeLattice` | keep | `addAll` and `retainAll` change a set. The lattice makes a new set, so a fold can use it. |
| `BAGS`, `BAG_JSON`, `BAG_JOIN`, `BAG_ITEMS`, `LIST_TO_BAG`, `BAG_TO_HASH_SET`, `BAG_TO_TREE_SET`, `LIST_TO_HASH_SET`, `LIST_TO_TREE_SET` | keep | The structures of the bag as data, and the maps that keep the join. |
| `HASH_SETS`, `HASH_SET_JSON`, `HASH_SET_UNION`, `HASH_SET_INTERSECTION`, `HASH_SET_LATTICE`, `HASH_SET_ITEMS` | keep | The lattice of `HashSet` as data. |
| `TREE_SETS`, `TREE_SET_JSON`, `TREE_SET_UNION`, `TREE_SET_INTERSECTION`, `TREE_SET_LATTICE`, `TREE_SET_ITEMS` | keep | The lattice of `TreeSet` as data. |
| `RANGE_SETS`, `RANGE_SET_JSON`, `RANGE_SET_UNION`, `RANGE_SET_INTERSECTION`, `RANGE_SET_LATTICE` | keep | The lattice of `RangeSet` as data. |
| `Tree`, `TreeNode`, `treeOf`, `foldTree`, `mapTree`, `TreeRow`, `treeRows`, `treeOfRows` | keep | A document, a page and a folder are trees. One fold gives a count, a height or a drawing, and deep trees cause no stack error. |
| `TreePath`, `TreePlace`, `treePlaces`, `pathOf`, `treeAt` | keep | A place holds its parent, so the walk of a deep tree takes linear memory. A caller makes only the paths that it needs. |
| `SummedTree`, `SummedTrees`, `summedTrees` | keep | `SummaryTree` keeps the summary of a list. This tree keeps one for each node, and an edit changes only the path to the root. |
| `TreeChange`, `diffTree` | keep | A view that draws a tree again needs only the places that changed. |
| `TREES`, `TREE_JSON`, `TREE_VALUES`, `FORESTS`, `FOREST_JSON`, `FOREST_JOIN`, `FOREST_TO_LIST` | keep | The structures of the tree and of a list of trees as data. |
| `TEXTS`, `COUNTS`, `COUNT_ADD`, `LISTS`, `LIST_JSON`, `LIST_JOIN`, `LIST_MONAD`, `LIST_LENGTH`, `TYPES`, `Draw`, `Decoded` | keep | The structures as data. A tool reads `TYPES` and tests each law that a structure claims. |

## The rows of a table

The next release adds these names to the entry `./structure`. [The census](TABLE-CENSUS.md) tells who needs them. The name `Table` is the object from texts to values, so these names have the word `Rows`.

| Names | Verdict | Reason |
|---|---|---|
| `selectRows`, `projectRows`, `sortRows`, `RowOrder` | keep | `filter` and `sort` of an array have no rule for a missing value, for more than one key or for the type of the fields. |
| `joinRows`, `JoinKind`, `JoinOn`, `JoinedLeft`, `JoinedRight` | keep | Two programs have a join on equal keys of their own, and each one makes its own text for a key. |
| `groupRows`, `RowGroup`, `groupTotals`, `GroupTotal`, `RowKey`, `KeyCell` | keep | `groupBy` of the root needs one value as a key. These functions take a key over some fields, and a total needs no list of the rows. |
| `ROWS`, `ROWS_JSON`, `ROWS_APPEND`, `ROWS_SELECT`, `ROWS_PROJECT`, `ROWS_JOIN`, `ROWS_TO_BAG` | keep | The table as data, and the maps that keep the append of two tables. |

## The decisions for Mark

Each decision changes the API. Before 1.0, a change of the API raises the MINOR version.

- **D1. `subList`: a copy or a view.** The code gives a copy, and since C13 the doc tells a copy. A view follows the changes of its list, as in Java. A copy is simpler and safe. The recommendation is a copy. Version 0.10.0 keeps the copy, and the list test of each list examines it.
- **D2. One set of option names.** `hashMap` takes `keyEq` and `keyHash`. `linkedHashMap` and `hashSet` take `eq` and `hash`. The recommendation is `eq` and `hash` for each one, with the old names for one MINOR version. Version 0.10.0 does this. The old names have `@deprecated`, and `eq` and `hash` win when both are given.
- **D3. The 70 removals.** Remove the names with the verdict "remove" in one MINOR version. `@procedures/collections` then removes the same names when it updates. The review first had 75. The guide to write a layer then used five tools of the middleware, so they stay. Version 0.10.0 removes the 70 names. C28 removes `reentrantSynchronized`, the 71st name with the verdict "remove", and C29 removes `safe`, the 72nd. The code of `KEY_DIGITS` stays inside `rank.ts`.
- **D4. One name for each function.** Remove the aliases `unmodifiableList`, `unmodifiableMap`, `unmodifiableCollection`, `mutableListOf` and `mutableMapOf`. Three functions make a list from an iterable: `toList`, `collectToList` and `toArray`. Keep one of them. Version 0.10.0 removes the five aliases and `toList`, the second name of `arrayList`. `collectToList` is a collector, and `toArray` gives an array, so both stay.
- **D5. A clock for the TTL behaviors.** `TTLCache` takes a clock as an option. The default is the clock of the system, so the change is backward compatible. Version 0.10.0 does this: the option `clock` of `ttlMap`, `ttlCollection`, `TTLCache` and `ttlCache` takes a `Clock` of `@mark1russell7/algebra/clock`. The options of `lruMap` and of the `bounded` layers take the same `clock`, for the `timestamp` of `onEvict` and `onOverflow`.
- **D6. The iterable functions.** The iterator helpers of the language work on an iterator, but not on each iterable. The recommendation is to keep the functions, and to tell in the doc when to use the language helpers. Version 0.10.0 keeps the functions. The iterables guide tells when to use the language helpers.

## The answers of the maintainer

- **S1. A home for events.** `Emitter` and `createEmitter` are a set of listeners for each key. The emitter stays in collections, with the verdict "keep".
- **S2. A home for concurrency.** The channels, `select`, `ticker`, `timeout`, `workerPool` and the pipeline functions go to `@mark1russell7/service`, on its clock. The pull request systems#384 adds them as `@mark1russell7/service/channel`. Service then depends on collections for `asyncQueue`, so collections keeps no re-export. It marks the names `@deprecated` in place for one MINOR version, and removes them in the next.
