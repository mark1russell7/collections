/** The parts of the comparison libraries with no types of their own that the bench uses. */

declare module "yallist" {
  export default class Yallist<T> implements Iterable<T> {
    readonly length: number;
    push(value: T): void;
    shift(): T | undefined;
    [Symbol.iterator](): Iterator<T>;
  }
}

declare module "functional-red-black-tree" {
  interface Tree<K, V> {
    insert(key: K, value: V): Tree<K, V>;
    get(key: K): V | undefined;
    forEach(visit: (key: K, value: V) => void): void;
  }
  export default function createTree<K, V>(compare?: (a: K, b: K) => number): Tree<K, V>;
}
