/**
 * The steps of an operation with no clock: each read and each write of a field, an array place or a map entry of the
 * structure. A clock tells the load of the machine too, and this count is the same on each machine. So the count finds a
 * hidden walk over the elements, for example the moves of `shift` on an array.
 *
 * A `Proxy` stands before the structure and before each object that the structure reaches. A native method of an array
 * goes through the proxy, so each place that it moves counts. A native `Map` hides its table, so each call of its methods
 * and each entry of an iteration counts as one step.
 */

/** A structure that counts its steps. */
export interface Watched<S> {
  readonly structure: S;
  /** This function gives the count of the steps since the start. */
  readonly steps: () => number;
}

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;

/** This function puts the counter before a structure. The counter keeps the behavior of the structure. */
export function watchSteps<S extends object>(made: S): Watched<S> {
  let steps = 0;
  /** The proxy of each object, so that one object has one identity. */
  const proxies = new WeakMap<object, object>();
  /** The object of each proxy. */
  const raws = new WeakMap<object, object>();

  const raw = (value: unknown): unknown => (isObject(value) ? (raws.get(value) ?? value) : value);

  const watch = (value: unknown): unknown => {
    if (!isObject(value) || raws.has(value)) return value;
    const known = proxies.get(value);
    if (known !== undefined) return known;
    const proxy = new Proxy(value, value instanceof Map ? mapHandler : handler);
    proxies.set(value, proxy);
    raws.set(proxy, value);
    return proxy;
  };

  const handler: ProxyHandler<object> = {
    get(target, key, receiver) {
      steps++;
      return watch(Reflect.get(target, key, receiver));
    },
    set(target, key, value) {
      steps++;
      return Reflect.set(target, key, raw(value));
    },
  };

  const countedEntries = function* (entries: Iterable<unknown>): Generator {
    for (const entry of entries) {
      steps++;
      yield Array.isArray(entry) ? entry.map(watch) : watch(entry);
    }
  };

  // The methods of a native Map work only on the map itself, not on a proxy
  const mapHandler: ProxyHandler<object> = {
    get(target, key) {
      steps++;
      const member: unknown = Reflect.get(target, key, target);
      if (typeof member !== "function") return member;
      return (...args: unknown[]): unknown => {
        const result: unknown = member.apply(target, args.map(raw));
        return isObject(result) && Symbol.iterator in result && "next" in result ? countedEntries(result as Iterable<unknown>) : watch(result);
      };
    },
  };

  return { structure: watch(made) as S, steps: () => steps };
}
