/** The diff of two trees: the places that changed. */

import { defaultEq } from "../utils/defaults.js";
import type { TreeNode, TreePlace } from "./tree.js";

/** One change between two trees. `pathOf(change.place)` gives its path. */
export type TreeChange<N> =
  /** The value of a node changed. The place is in the new tree, and `before` is the old node. The path is the same in the two trees. */
  | { readonly kind: "value"; readonly place: TreePlace<N>; readonly before: N }
  /** The new tree has a node that the old tree does not have. The place is in the new tree. */
  | { readonly kind: "added"; readonly place: TreePlace<N> }
  /** The old tree has a node that the new tree does not have. The place is in the old tree. */
  | { readonly kind: "removed"; readonly place: TreePlace<N> };

const childPlace = <N extends TreeNode<N>>(parent: TreePlace<N>, index: number): TreePlace<N> | undefined => {
  const node = parent.node.children[index];
  return node === undefined ? undefined : { node, parent, index };
};

/**
 * This function gives the changes from one tree to a different one, in the order of `treePlaces`. Two equal trees give an
 * empty list. A node that the two trees share has no change, so the diff does not read its children. Thus the diff after
 * an edit of a `SummedTree` reads only the nodes on the path of the edit and their children.
 *
 * The function compares the children by their index. An added or a removed tree is one change, at its root. A new child
 * before other children thus gives changes for the children after it too, and not one insert.
 *
 * @param before - The old tree.
 * @param after - The new tree.
 * @param equals - The equality of two values. The default is the default equality of the collections.
 *
 * @example
 * const changes = diffTree(treeOf("a", [treeOf("b")]), treeOf("a", [treeOf("c"), treeOf("d")]));
 * changes.map(({ kind, place }) => [kind, pathOf(place)]); // [["value", [0]], ["added", [1]]]
 */
export function diffTree<N extends TreeNode<N>>(before: N, after: N, equals: (a: N["value"], b: N["value"]) => boolean = defaultEq): readonly TreeChange<N>[] {
  const changes: TreeChange<N>[] = [];
  const open: (readonly [old: TreePlace<N> | undefined, place: TreePlace<N> | undefined])[] = [
    [
      { node: before, parent: undefined, index: 0 },
      { node: after, parent: undefined, index: 0 },
    ],
  ];
  for (let pair = open.pop(); pair !== undefined; pair = open.pop()) {
    const [old, place] = pair;
    if (old === undefined) changes.push({ kind: "added", place: place! });
    else if (place === undefined) changes.push({ kind: "removed", place: old });
    else if (old.node !== place.node) {
      if (!equals(old.node.value, place.node.value)) changes.push({ kind: "value", place, before: old.node });
      const count = Math.max(old.node.children.length, place.node.children.length);
      for (let index = count - 1; index >= 0; index--) open.push([childPlace(old, index), childPlace(place, index)]);
    }
  }
  return changes;
}
