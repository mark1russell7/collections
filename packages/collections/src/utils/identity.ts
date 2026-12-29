/**
 * This function makes a register of identities. The register gives each object, function and symbol a number in the order
 * of its first use. Each user of the numbers has its own register, so one user does not change the order of another.
 */
export function identityNumbers(): (value: WeakKey) => number {
  const numbers = new WeakMap<WeakKey, number>();
  let next = 0;
  return (value) => {
    let number = numbers.get(value);
    if (number === undefined) {
      number = next++;
      numbers.set(value, number);
    }
    return number;
  };
}
