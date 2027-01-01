import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  countMonoid,
  diffTree,
  FOREST_JSON,
  FOREST_TO_LIST,
  FORESTS,
  foldMap,
  foldTree,
  listMonoid,
  mapTree,
  type Monoid,
  pathOf,
  type SummedTree,
  summedTrees,
  type Tree,
  TREE_JSON,
  type TreeChange,
  treeAt,
  treeOf,
  treeOfRows,
  type TreePath,
  treePlaces,
  treeRows,
  TREES,
} from "./index.js";

const OPTIONS = { seed: 0x7ee, numRuns: 200 };

const { trees } = fc.letrec<{ trees: Tree<string> }>((tie) => ({
  trees: fc.record({
    value: fc.string({ maxLength: 2 }),
    children: fc.oneof({ depthSize: "small", withCrossShrink: true }, fc.constant([]), fc.array(tie("trees"), { maxLength: 4 })),
  }),
}));

/** The plain recursive forms. They are correct for a tree with few levels, and the tests compare the functions with them. */
const valuesOf = (tree: Tree<string>): string[] => [tree.value, ...tree.children.flatMap(valuesOf)];
const pathsOf = (tree: Tree<string>, path: TreePath = []): TreePath[] => [path, ...tree.children.flatMap((child, at) => pathsOf(child, [...path, at]))];
const drawingOf = ({ value, children }: Tree<string>): string => `${value}(${children.map(drawingOf).join(",")})`;

/** A monoid that does not commute, so a summary in a wrong order fails. */
const text: Monoid<string> = { empty: "", combine: (a, b) => a + b };
const words = summedTrees({ monoid: text, measure: (word: string) => `<${word}>` });

const nodesOf = <N extends Tree<unknown> & { readonly children: readonly N[] }>(tree: N): N[] => [...treePlaces(tree)].map(({ node }) => node);

const menu = treeOf("menu", [treeOf("hot", [treeOf("tea"), treeOf("soup")]), treeOf("cold")]);

describe("the places of a tree", () => {
  it("come in the order of the nodes, and each path leads to its node", async () => {
    await fc.assert(
      fc.property(trees, (tree) => {
        const places = [...treePlaces(tree)];
        expect(places.map(({ node }) => node.value)).toEqual(valuesOf(tree));
        expect(places.map(pathOf)).toEqual(pathsOf(tree));
        for (const place of places) expect(treeAt(tree, pathOf(place))).toBe(place.node);
      }),
      OPTIONS,
    );
  });

  it("treeAt gives undefined for a path to no node", () => {
    expect(treeAt(menu, [0, 1])?.value).toBe("soup");
    for (const path of [[2], [-1], [0.5], [1, 0], [2, 0, 0]]) expect(treeAt(menu, path)).toBeUndefined();
  });
});

describe("foldTree", () => {
  it("gives a count, a height and a drawing", () => {
    expect(foldTree<string, number>(menu, (_value, sizes) => sizes.reduce((a, b) => a + b, 1))).toBe(5);
    expect(foldTree<string, number>(menu, (_value, heights) => 1 + Math.max(0, ...heights))).toBe(3);
    const draw = foldTree<string, string[]>(menu, (value, parts) => [value, ...parts.flat().map((line) => `  ${line}`)]);
    expect(draw.join("\n")).toBe("menu\n  hot\n    tea\n    soup\n  cold");
  });

  it("gives each node the results of its children in order, and the fold with treeOf gives the same tree", async () => {
    await fc.assert(
      fc.property(trees, (tree) => {
        expect(foldTree<string, string>(tree, (value, children) => `${value}(${children.join(",")})`)).toBe(drawingOf(tree));
        expect(foldTree<string, Tree<string>>(tree, treeOf)).toEqual(tree);
      }),
      OPTIONS,
    );
  });
});

describe("mapTree", () => {
  it("changes each value and keeps the shape", async () => {
    await fc.assert(
      fc.property(trees, (tree) => {
        const mapped = mapTree(tree, (value) => value.length);
        expect([...treePlaces(mapped)].map(pathOf)).toEqual(pathsOf(tree));
        expect(nodesOf(mapped).map(({ value }) => value)).toEqual(valuesOf(tree).map((value) => value.length));
      }),
      OPTIONS,
    );
  });

  it("gives the function the value only, so a function with an optional argument is safe", () => {
    expect(mapTree(treeOf("1", [treeOf("1")]), Number.parseInt as (value: string) => number)).toEqual(treeOf(1, [treeOf(1)]));
  });
});

describe("the rows of a tree", () => {
  it("give the same tree back", async () => {
    expect(treeRows(menu)).toEqual([["menu", 2], ["hot", 2], ["tea", 0], ["soup", 0], ["cold", 0]]);
    await fc.assert(
      fc.property(trees, (tree) => {
        expect(treeOfRows(treeRows(tree))).toEqual(tree);
      }),
      OPTIONS,
    );
  });

  it("give undefined when the counts do not make one tree", () => {
    for (const counts of [[], [1], [0, 0], [-1], [0.5, 0], [Number.NaN], [Number.POSITIVE_INFINITY], [2, 0], [1, 0, 0]]) {
      expect(treeOfRows(counts.map((count) => ["a", count] as const))).toBeUndefined();
    }
  });
});

/** This function gives the nodes that a tree has and an older tree does not have. The two trees share the other nodes. */
const newNodes = <N extends Tree<unknown> & { readonly children: readonly N[] }>(tree: N, old: N): N[] => {
  const known = new Set(nodesOf(old));
  return nodesOf(tree).filter((node) => !known.has(node));
};

type Words = SummedTree<string, string>;

/** This function checks the summary of each node against the fold of its values. */
const expectSummaries = (tree: Words): void => {
  for (const node of nodesOf(tree)) expect(node.summary).toBe(foldMap(text, valuesOf(node), (word) => `<${word}>`));
};

describe("summedTrees", () => {
  it("keeps the summary of each node, and it does not change the tree", async () => {
    await fc.assert(
      fc.property(trees, (tree) => {
        const summed = words.of(tree);
        expect(treeRows(summed)).toEqual(treeRows(tree));
        expectSummaries(summed);
      }),
      OPTIONS,
    );
  });

  it("an edit makes new nodes from the edit to the root, and no other node", async () => {
    await fc.assert(
      fc.property(trees, fc.nat(), (tree, pick) => {
        const old = words.of(tree);
        const paths = pathsOf(tree);
        const path = paths[pick % paths.length]!;
        const next = words.edit(old, path, ({ children }) => words.node("new", children));
        const onPath = Array.from({ length: path.length + 1 }, (_, level) => treeAt(next, path.slice(0, level)));
        expect(newNodes(next, old)).toEqual(onPath);
        expect(treeAt(next, path)?.value).toBe("new");
        expectSummaries(next);
        expectSummaries(old);
      }),
      OPTIONS,
    );
  });

  it("the count of the new nodes finds an edit that makes each summary again", () => {
    const old = words.of(menu);
    expect(newNodes(words.edit(old, [0, 1], ({ children }) => words.node("new", children)), old)).toHaveLength(3);
    expect(newNodes(words.of(old), old)).toHaveLength(5);
  });

  it("an edit measures the new value only, and joins one summary for each child of a parent", () => {
    const calls = { measure: 0, combine: 0 };
    const monoid: Monoid<number> = { empty: 0, combine: (a, b) => (calls.combine++, a + b) };
    const sizes = summedTrees({ monoid, measure: (size: number) => (calls.measure++, size) });
    const folder = (children: readonly Tree<number>[]): Tree<number> => treeOf(1, children);
    const leaves = Array.from({ length: 10 }, () => treeOf(1));
    const old = sizes.of(folder([folder(leaves), folder(leaves), folder(leaves)]));
    Object.assign(calls, { measure: 0, combine: 0 });
    expect(sizes.edit(old, [1, 4], () => sizes.node(8)).summary).toBe(old.summary + 7);
    expect(calls).toEqual({ measure: 1, combine: 13 });
  });

  it("an edit of the children adds, removes and moves the trees", () => {
    const old = words.of(menu);
    const added = words.edit(old, [0], ({ value, children }) => words.node(value, [...children, words.node("cake")]));
    expect(added.summary).toBe("<menu><hot><tea><soup><cake><cold>");
    expect(newNodes(added, old)).toHaveLength(3);
    const removed = words.edit(added, [0], ({ value, children }) => words.node(value, children.toSpliced(1, 1)));
    expect(removed.summary).toBe("<menu><hot><tea><cake><cold>");
    expect(words.edit(old, [], ({ value, children }) => words.node(value, children.toReversed())).summary).toBe("<menu><cold><hot><tea><soup>");
  });

  it("gives the same tree when the function gives the same node, and throws for a path to no node", () => {
    const old = words.of(menu);
    expect(words.edit(old, [0, 1], (node) => node)).toBe(old);
    expect(() => words.edit(old, [0, 7], (node) => node)).toThrow(new RangeError("the node at level 1 of the path has no child 7"));
    expect(() => words.edit(old, [-1], (node) => node)).toThrow(RangeError);
  });
});

/** This function replaces the tree at a path. The value `undefined` removes it, and a path to the end of the children adds one. */
const withTree = (tree: Tree<string>, [index, ...rest]: TreePath, next: Tree<string> | undefined): Tree<string> => {
  if (index === undefined) return next!;
  const child = rest.length === 0 ? next : withTree(tree.children[index]!, rest, next);
  return treeOf(tree.value, tree.children.toSpliced(index, 1, ...(child === undefined ? [] : [child])));
};

/** This function makes the new tree from the old tree and the changes. A removal of the last child comes first, so no index moves. */
const withChanges = (tree: Tree<string>, changes: readonly TreeChange<Tree<string>>[]): Tree<string> => {
  const removals = changes.filter(({ kind }) => kind === "removed").toReversed();
  const others = changes.filter(({ kind }) => kind !== "removed");
  return [...removals, ...others].reduce((result, { kind, place }) => {
    const path = pathOf(place);
    if (kind === "value") return withTree(result, path, treeOf(place.node.value, treeAt(result, path)!.children));
    return withTree(result, path, kind === "added" ? place.node : undefined);
  }, tree);
};

const summaryOf = (changes: readonly TreeChange<Tree<string>>[]): unknown[] => changes.map(({ kind, place }) => [kind, pathOf(place), place.node.value]);

describe("diffTree", () => {
  it("gives the changed paths in order, and an added or a removed tree one time", () => {
    const next = treeOf("menu", [treeOf("warm", [treeOf("tea")]), treeOf("cold", [treeOf("ice", [treeOf("lemon")])])]);
    const changes = diffTree(menu, next);
    expect(summaryOf(changes)).toEqual([
      ["value", [0], "warm"],
      ["removed", [0, 1], "soup"],
      ["added", [1, 0], "ice"],
    ]);
    expect(changes[0]).toMatchObject({ before: menu.children[0] });
    expect(summaryOf(diffTree(menu, treeOf("x", menu.children)))).toEqual([["value", [], "x"]]);
  });

  it("is empty for two equal trees, and the changes make the new tree from the old tree", async () => {
    await fc.assert(
      fc.property(trees, trees, (a, b) => {
        expect(diffTree(a, treeOfRows(treeRows(a))!)).toEqual([]);
        expect(withChanges(a, diffTree(a, b))).toEqual(b);
      }),
      OPTIONS,
    );
  });

  it("finds the one path of an edit, and reads no child of a node that the two trees share", () => {
    const old = words.of(menu);
    const next = words.edit(old, [1], () => words.node("iced"));
    Object.defineProperty(old.children[0], "children", {
      get: () => {
        throw new Error("the diff read a shared node");
      },
    });
    const [change, ...others] = diffTree(old, next);
    expect(others).toEqual([]);
    expect([change?.kind, pathOf(change!.place), change?.place.node.summary]).toEqual(["value", [1], "<iced>"]);
  });

  it("compares the values with the equality of the caller, and NaN is equal to NaN", () => {
    expect(diffTree(treeOf(Number.NaN), treeOf(Number.NaN))).toEqual([]);
    expect(diffTree(treeOf({ id: 1 }), treeOf({ id: 1 }))).toHaveLength(1);
    expect(diffTree(treeOf({ id: 1 }), treeOf({ id: 1 }), (a, b) => a.id === b.id)).toEqual([]);
  });
});

const LEVELS = 100_000;

/** This function makes a tree with one child at each level. */
const chain = (levels: number, last = "last"): Tree<string> => {
  let tree = treeOf(last);
  for (let level = 1; level < levels; level++) tree = treeOf("a", [tree]);
  return tree;
};

describe("a tree with 100,000 levels causes no stack error", () => {
  const deep = chain(LEVELS);
  const path: TreePath = Array.from({ length: LEVELS - 1 }, () => 0);

  it("in a recursive function it does cause one, so the tree is deep enough", () => {
    expect(() => drawingOf(deep)).toThrow(RangeError);
    expect(() => valuesOf(deep)).toThrow(RangeError);
  });

  it("in the walk, the fold and the map", () => {
    expect(foldTree<string, number>(deep, (_value, [height = 0]) => height + 1)).toBe(LEVELS);
    expect(treeAt(mapTree(deep, (value) => `${value}!`), path)?.value).toBe("last!");
    const places = [...treePlaces(deep)];
    expect(pathOf(places.at(-1)!)).toHaveLength(LEVELS - 1);
  });

  it("in the rows, the codec and the domains", () => {
    const back = TREE_JSON.decode.apply(JSON.parse(JSON.stringify(TREE_JSON.encode.apply(deep))));
    expect(back.tag === "ok" && TREES.equals(back.value, deep)).toBe(true);
    expect(TREES.contains(deep) && FORESTS.contains([deep])).toBe(true);
    expect(FORESTS.show([deep])).toBe(`[${TREES.show(deep)}]`);
    const forest = FOREST_JSON.decode.apply(FOREST_JSON.encode.apply([deep, deep]));
    expect(forest.tag === "ok" && FORESTS.equals(forest.value, [deep, deep])).toBe(true);
    const values = FOREST_TO_LIST.map.apply([deep, deep]);
    expect([values.length, values.at(-1)]).toEqual([2 * LEVELS, "last"]);
  });

  it("in the summary, an edit of the last node and the diff", () => {
    const counts = summedTrees({ monoid: countMonoid, measure: () => 1 });
    const old = counts.of(deep);
    const next = counts.edit(old, path, ({ value }) => counts.node(value, [counts.node("more")]));
    expect([old.summary, next.summary]).toEqual([LEVELS, LEVELS + 1]);
    const changes = diffTree(old, next);
    expect(changes.map(({ kind }) => kind)).toEqual(["added"]);
    expect(pathOf(changes[0]!.place)).toHaveLength(LEVELS);
    expect(diffTree(deep, chain(LEVELS, "end")).map(({ kind }) => kind)).toEqual(["value"]);
  });
});

it("a node with 200,000 children causes no stack error", () => {
  const wide = treeOf("a", Array.from({ length: 200_000 }, () => treeOf("b")));
  const counts = summedTrees({ monoid: countMonoid, measure: () => 1 });
  const old = counts.of(mapTree(wide, (value) => value));
  expect(old.summary).toBe(200_001);
  expect(diffTree(old, counts.edit(old, [199_999], () => counts.node("c")))).toHaveLength(1);
});

it("the same monoid serves a list and a tree", () => {
  const monoid = listMonoid<string>();
  const lists = summedTrees<string, readonly string[]>({ monoid, measure: (value) => [value] });
  expect(lists.of(menu).summary).toEqual(valuesOf(menu));
  expect(FOREST_TO_LIST.map.apply([menu])).toEqual(valuesOf(menu));
});
