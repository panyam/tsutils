export function mixinUuid() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- TypeScript requires a mixin's constructor to take ...args: any[] (TS2545).
  return function <T extends { new (...args: any[]): object }>(constructor: T) {
    // return function (constructor: Function) {
    let counter = 0;
    return class extends constructor {
      // Globally unique ID for all elements.
      readonly uuid: number = counter++;
    };
  };
}
