/**
 * The behaviors (regressions: BUGS-2026-07 L11, synchronized locked after the operation and
 * readWriteLock counted readers twice; L12, safeDeque.poll removed two elements; L14, readonly
 * did not block setIfAbsent or the writable views).
 */

import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { arrayDeque } from "../impl/array-deque.js";
import { hashMap } from "../impl/hash-map.js";
import { hashSet } from "../impl/hash-set.js";
import { treeMap } from "../impl/tree-map.js";
import { arrayList } from "../impl/array-list.js";
import { linkedHashMap } from "../impl/linked-hash-map.js";
import { treeSet } from "../impl/tree-set.js";
import { boundedList } from "../behaviors/bounded.js";
import { eventedList, eventedMap } from "../behaviors/evented.js";
import { safeDeque } from "../behaviors/safe.js";
import { readonly, readonlyCollection, readonlyList, readonlyMap, readonlyQueue } from "../behaviors/readonly.js";
import { synchronized, readWriteLock } from "../behaviors/synchronized.js";
import type { List } from "../interfaces/list.js";
import type { MapLike } from "../interfaces/map.js";
import { isNone, isSome } from "@mark1russell7/optional";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("safeDeque (L12)", () => {
  it("poll removes one element and returns it", () => {
    const deque = safeDeque<number>()(arrayDeque([1, 2, 3]));
    const first = deque.safe.poll();
    expect(isSome(first) && first.value).toBe(1);
    expect(deque.toArray()).toEqual([2, 3]);
    deque.clear();
    expect(isNone(deque.safe.poll())).toBe(true);
  });
});

describe("readonly (L14)", () => {
  it("blocks every mutation of a map, also setIfAbsent and the poll methods", () => {
    const map = readonly<ReturnType<typeof treeMap<number, string>>>()(treeMap<number, string>([[1, "a"], [2, "b"]]));
    for (const mutate of [
      () => map.set(3, "c"),
      () => map.setIfAbsent(3, "c"),
      () => map.delete(1),
      () => map.pollFirstEntry(),
      () => map.pollLastEntry(),
      () => map.merge(1, "x", (a, b) => a + b),
      () => map.clear(),
    ]) {
      expect(mutate).toThrow("readonly");
    }
    expect(map.get(1)).toBe("a");
    expect(map.size).toBe(2);
  });

  it("makes the views readonly too", () => {
    const map = readonly<ReturnType<typeof treeMap<number, string>>>()(treeMap<number, string>([[1, "a"], [2, "b"]]));
    expect(() => map.headMap(2).set(0, "z")).toThrow("readonly");
    expect(() => map.descendingMap().clear()).toThrow("readonly");
    const list = readonly<ReturnType<typeof arrayList<number>>>()(arrayList([1, 2, 3]));
    expect(() => list.subList(0, 2).add(9)).toThrow("readonly");
    expect(list.toArray()).toEqual([1, 2, 3]);
  });
});

/** A collection with an async method whose body awaits: overlapping calls interleave without a lock. */
class AsyncCounter {
  value = 0;
  log: string[] = [];
  async increment(label: string): Promise<number> {
    this.log.push(`start ${label}`);
    const read = this.value;
    await sleep(5);
    this.value = read + 1;
    this.log.push(`end ${label}`);
    return this.value;
  }
  peek(): number {
    return this.value;
  }
}

describe("synchronized (L11)", () => {
  it("runs the async calls one after the other", async () => {
    const counter = synchronized<AsyncCounter>()(new AsyncCounter());
    await Promise.all([counter.increment("a"), counter.increment("b"), counter.increment("c")]);
    // Without the lock, the three calls read 0 and the result is 1
    expect(counter.value).toBe(3);
    expect(counter.log).toEqual(["start a", "end a", "start b", "end b", "start c", "end c"]);
  });

  it("runs a plain method at once", () => {
    const counter = synchronized<AsyncCounter>()(new AsyncCounter());
    expect(counter.peek()).toBe(0);
  });
});

describe("readWriteLock (L11)", () => {
  it("lets a writer in after readers that were woken by a writer", async () => {
    const map = readWriteLock<ReturnType<typeof hashMap<string, number>>>()(hashMap<string, number>());
    const locked = map as unknown as {
      set(key: string, value: number): Promise<number | undefined>;
      get(key: string): Promise<number>;
    };
    // A writer holds the lock while readers queue; then the readers run; then a second writer must get the lock
    const first = locked.set("a", 1);
    const readers = [locked.get("a"), locked.get("a")];
    await first;
    expect(await Promise.all(readers)).toEqual([1, 1]);
    const second = await Promise.race([locked.set("a", 2).then(() => "written"), sleep(200).then(() => "starved")]);
    expect(second).toBe("written");
    expect(await locked.get("a")).toBe(2);
  });
});

describe("readWriteLock and iteration (C32)", () => {
  type Locked = {
    set(key: string, value: number): Promise<number | undefined>;
    keys(): Promise<Iterable<string>>;
    values(): Promise<Iterable<number>>;
    entries(): Promise<Iterable<unknown>>;
  };

  it("iterates the view with for of, as the collection below it", () => {
    const map = hashMap<string, number>();
    map.set("a", 1);
    map.set("b", 2);
    const lockedMap = readWriteLock<typeof map>()(map);
    const list = arrayList([1, 2, 3]);
    const lockedList = readWriteLock<typeof list>()(list);
    expect([...lockedMap]).toEqual([...map]);
    expect([...lockedList]).toEqual([1, 2, 3]);
    const seen: number[] = [];
    for (const value of lockedList) seen.push(value);
    expect(seen).toEqual([1, 2, 3]);
  });

  it("gives a promise of a copy for keys, values and entries, read under the lock", async () => {
    const map = hashMap<string, number>();
    const locked = readWriteLock<typeof map>()(map) as unknown as Locked;
    const write = locked.set("a", 1);
    const keys = locked.keys();
    expect(keys).toBeInstanceOf(Promise);
    await write;
    const read = await keys;
    await locked.set("b", 2);
    // The copy has the key of the write before it, and not the key of the write after it
    expect([...read]).toEqual(["a"]);
    expect([...(await locked.values())]).toEqual([...map.values()]);
    expect([...(await locked.entries())]).toEqual([...map.entries()]);
  });

  it("gives an iterator for descendingIterator", async () => {
    const set = treeSet<number>([1, 2, 3]);
    const locked = readWriteLock<typeof set>()(set) as unknown as { descendingIterator(): Promise<Iterator<number>> };
    const iterator = await locked.descendingIterator();
    expect([iterator.next().value, iterator.next().value, iterator.next().value]).toEqual([3, 2, 1]);
    expect(iterator.next().done).toBe(true);
  });
});

describe("readonly over a read that changes internal state (audit pass 2)", () => {
  it("reads a LinkedHashMap with accessOrder, and still blocks a write", () => {
    const lru = linkedHashMap<string, number>({ accessOrder: true });
    lru.set("a", 1);
    lru.set("b", 2);
    const map = readonly<typeof lru>()(lru);
    expect(map.get("a")).toBe(1);
    expect(map.getOrUndefined("b")).toBe(2);
    expect([...lru.keys()]).toEqual(["a", "b"]);
    expect(() => map.set("c", 3)).toThrow(/readonly/);
  });
});

describe("boundedList with drop-oldest (audit pass 2)", () => {
  it("drops one element for an unshift: the last one", () => {
    const list = boundedList<number>({ capacity: 3, policy: "drop-oldest" })(arrayList([1, 2, 3]));
    list.unshift(0);
    expect(list.toArray()).toEqual([0, 1, 2]);
  });

  it("inserts at the index of the caller after the drop, also at the end", () => {
    const list = boundedList<number>({ capacity: 3, policy: "drop-oldest" })(arrayList([1, 2, 3]));
    list.insert(3, 4);
    expect(list.toArray()).toEqual([2, 3, 4]);
    list.insert(1, 9);
    expect(list.toArray()).toEqual([9, 3, 4]);
  });

  it("keeps the order of insertAll when it drops", () => {
    const list = boundedList<number>({ capacity: 3, policy: "drop-oldest" })(arrayList([1, 2, 3]));
    list.insertAll(3, [4, 5]);
    expect(list.toArray()).toEqual([3, 4, 5]);
  });
});

describe("readonly: the text of the error and the fields (C10)", () => {
  it("each form throws its own text, or the text of the caller", () => {
    const list = arrayList([1]);
    for (const [view, text] of [
      [readonlyList<number>()(list), "Cannot modify readonly list"],
      [readonlyQueue<number>()(arrayDeque([1])), "Cannot modify readonly queue"],
      [readonlyMap<number, number>()(hashMap([[1, 1]])), "Cannot modify readonly map"],
      [readonlyCollection<number>()(hashSet([1])), "Cannot modify readonly collection"],
      [readonlyList<number>({ errorMessage: "frozen" })(list), "frozen"],
      [readonlyQueue<number>({ errorMessage: "frozen" })(arrayDeque([1])), "frozen"],
      [readonlyMap<number, number>({ errorMessage: "frozen" })(hashMap([[1, 1]])), "frozen"],
      [readonlyCollection<number>({ errorMessage: "frozen" })(hashSet([1])), "frozen"],
    ] as unknown as [{ clear(): void }, string][]) {
      expect(() => view.clear()).toThrow(new Error(text));
    }
  });

  it("throws for a write and a delete of a field", () => {
    const view = readonly<{ field?: number }>({ errorMessage: "frozen" })({ field: 1 });
    expect(() => void (view.field = 2)).toThrow("frozen");
    expect(() => delete view.field).toThrow("frozen");
    expect(view.field).toBe(1);
  });

  it("gives one function for a method, so two reads of it are equal", () => {
    const view = readonly<ReturnType<typeof arrayList<number>>>()(arrayList([1]));
    expect(view.get).toBe(view.get);
  });
});

/** This class records the operations that run at one time. Each operation awaits, so the operations can overlap. */
class Resource {
  running: string[] = [];
  readonly overlaps: string[][] = [];
  private async run(kind: string): Promise<string> {
    this.running.push(kind);
    this.overlaps.push([...this.running]);
    await tick();
    this.running.splice(this.running.indexOf(kind), 1);
    return kind;
  }
  get = (): Promise<string> => this.run("read");
  peek = (): Promise<string> => this.run("read");
  set = (): Promise<string> => this.run("write");
  add = (): Promise<string> => this.run("write");
}
const tick = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

describe("readWriteLock over a layer that calls its own methods (C10)", () => {
  it.each([["evented", eventedList<number>()], ["bounded", boundedList<number>({ capacity: 9 })]] as const)(
    "gives the result of addAll after the elements are in the list: %s",
    async (_name, layer) => {
      const list = readWriteLock<List<number>>()(layer(arrayList<number>()));
      expect(await list.addAll([1, 2])).toBe(true);
      expect([...list]).toEqual([1, 2]);
    },
  );

  it("does not wait for its own lock in setIfAbsent of an evented map", async () => {
    const map = readWriteLock<MapLike<number, string>>()(eventedMap<number, string>()(hashMap<number, string>()));
    expect(await map.setIfAbsent(1, "a")).toBe("a");
    expect(await map.has(1)).toBe(true);
  }, 2000);
});

describe("readWriteLock admits many readers or one writer (C10)", () => {
  it("never runs a writer with another operation, runs readers together, and finishes each operation", async () => {
    const script = fc.array(fc.tuple(fc.constantFrom("get", "peek", "set", "add"), fc.nat(2)), { minLength: 1, maxLength: 30 });
    await fc.assert(
      fc.asyncProperty(script, async (calls) => {
        const resource = new Resource();
        const locked = readWriteLock<Resource>()(resource);
        const results: Promise<string>[] = [];
        for (const [name, ticks] of calls as ["get" | "peek" | "set" | "add", number][]) {
          results.push(locked[name]());
          for (let i = 0; i < ticks; i++) await tick();
        }
        expect(await Promise.all(results)).toEqual(calls.map(([name]) => (name === "get" || name === "peek" ? "read" : "write")));
        for (const running of resource.overlaps) {
          if (running.includes("write")) expect(running).toEqual(["write"]);
        }
        expect(resource.overlaps).toHaveLength(calls.length);
      }),
      { numRuns: 100 },
    );
  });

  it("runs two readers together, and a reader after a waiting writer", async () => {
    const resource = new Resource();
    const locked = readWriteLock<Resource>()(resource);
    await Promise.all([locked.get(), locked.peek(), locked.set(), locked.get(), locked.add(), locked.get()]);
    expect(resource.overlaps).toEqual([["read"], ["read", "read"], ["write"], ["write"], ["read"], ["read", "read"]]);
  });

  it("releases the lock after an operation that throws", async () => {
    const list = arrayList<number>([1]);
    const locked = readWriteLock<typeof list>()(list) as unknown as Record<"get" | "removeAt", (index: number) => Promise<number>>;
    await expect(locked.removeAt(9)).rejects.toThrow(RangeError);
    await expect(locked.get(9)).rejects.toThrow(RangeError);
    expect(await locked.removeAt(0)).toBe(1);
  });

  it("each read of the package runs next to another read", async () => {
    const reads = ["get", "has", "contains", "containsAll", "containsValue", "indexOf", "lastIndexOf", "peek", "peekFirst", "peekLast",
      "first", "last", "toArray", "keys", "values", "entries", "forEach", "getOrDefault", "getOrUndefined", "descendingIterator"];
    let running = 0;
    let most = 0;
    const read = async (): Promise<void> => {
      most = Math.max(most, ++running);
      await tick();
      running--;
    };
    for (const name of reads) {
      most = 0;
      const locked = readWriteLock<Record<string, () => Promise<void>>>()({ [name]: read });
      await Promise.all([locked[name]!(), locked[name]!()]);
      expect([name, most]).toEqual([name, 2]);
    }
  });
});

describe("synchronized (C10)", () => {
  it("gives the error of a call to its caller, and runs the next call", async () => {
    const calls = synchronized<{ run(fail: boolean): Promise<string> }>()({
      async run(fail) {
        await tick();
        if (fail) throw new Error("failed");
        return "done";
      },
    });
    const [failed, next] = [calls.run(true), calls.run(false)];
    await expect(failed).rejects.toThrow("failed");
    expect(await next).toBe("done");
  });

  it("waits for a promise of a plain method, and gives a field as it is", async () => {
    const target = { size: 3, load: () => Promise.resolve("loaded") };
    const locked = synchronized<typeof target>()(target);
    expect(locked.size).toBe(3);
    expect(await locked.load()).toBe("loaded");
  });
});
