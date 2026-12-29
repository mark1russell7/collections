/** This map gives each object, function and symbol a number in the order of its first use. */
const identities = new WeakMap<WeakKey, number>();
let nextIdentity = 0;

/** This function gives the number of a value in `identities`, and adds the value at its first use. */
export const identityOf = (value: WeakKey): number => {
  let identity = identities.get(value);
  if (identity === undefined) {
    identity = nextIdentity++;
    identities.set(value, identity);
  }
  return identity;
};
