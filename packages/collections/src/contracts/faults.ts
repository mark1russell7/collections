/**
 * The planted faults of the laws. A fault changes one public method of one subject: the method does nothing, or it
 * does its work and loses its result. The law of the subject must then fail. `planted-faults.test.ts` plants each of them.
 */

import type { Middleware } from "../core/middleware.js";

/** One public method of a class, from the report of the public API. */
export interface Method {
  readonly name: string;
  /** The value is `true` for a method that gives nothing. */
  readonly isVoid: boolean;
  readonly isGetter: boolean;
}

/** This function gives the public methods and getters of each class of the API report. */
export function methodsOfClasses(report: string): ReadonlyMap<string, readonly Method[]> {
  const classes = new Map<string, readonly Method[]>();
  for (const [, name, body] of report.matchAll(/^(?:export )?declare class (\w+)[^\n]*\{\n([^]*?)^\}/gm)) {
    const methods = new Map<string, Method>();
    for (const line of body!.split("\n")) {
      const [, getter, method] = /^ {2}(get )?(\w+|\[Symbol\.\w+\])(?:<.+>)?\(/.exec(line) ?? [];
      if (method === undefined || method === "constructor") continue;
      methods.set(method, { name: method, isVoid: line.endsWith("): void;"), isGetter: getter !== undefined });
    }
    classes.set(name!, [...methods.values()]);
  }
  return classes;
}

const keyOf = (name: string): string | symbol => (name === "[Symbol.iterator]" ? Symbol.iterator : name === "[Symbol.asyncIterator]" ? Symbol.asyncIterator : name);

/** This function gives the faulty form of a method: it does nothing, or it does its work and gives `undefined`. */
const faulty = (method: Method, run: Function): Function =>
  method.isVoid
    ? () => undefined
    : function (this: unknown, ...args: unknown[]) {
        const result: unknown = run.apply(this, args);
        // Nobody waits for a lost promise, so its error is not an error of the test run
        if (result instanceof Promise) result.catch(() => undefined);
        return undefined;
      };

/** This function plants a fault in a method of a prototype. It gives the function that puts the method back. */
export function plantFault(prototype: object, method: Method): () => void {
  const key = keyOf(method.name);
  const own = Object.getOwnPropertyDescriptor(prototype, key);
  if (own === undefined) throw new Error(`the class has no own method ${method.name}`);
  const planted = method.isGetter ? { get: () => undefined } : { value: faulty(method, own.value as Function), writable: true };
  Object.defineProperty(prototype, key, { ...planted, configurable: true, enumerable: own.enumerable ?? false });
  return () => void Object.defineProperty(prototype, key, own);
}

/** The faults of a method of a layer. */
export type LayerFault = (layered: any, base: any, method: string | symbol) => unknown;

/** This function puts a fault over a layer: `fault` gives the value of the method, and each other member stays as it is. */
export const withFaultyLayer =
  (make: () => Middleware<any, any>, method: string, fault: LayerFault) => (): Middleware<any, any> => (base) => {
    const layered = make()(base);
    const key = keyOf(method);
    return new Proxy(layered, {
      get: (target, member) => {
        if (member === key) return fault(target, base, key);
        const value: unknown = Reflect.get(target, member, target);
        return typeof value === "function" ? (value as Function).bind(target) : value;
      },
    });
  };
