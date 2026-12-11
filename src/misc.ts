export function encodeAs(value: number, alphabet: string): string {
  let out = "";
  const nDig = alphabet.length;
  while (value > 0) {
    const digit = value % nDig;
    out = alphabet[digit] + out;
    value = Math.floor(value / nDig);
  }
  return out;
}

export function dictGet<V>(dict: { [key: string]: V }, key: string, onmissing: V | ((key: string) => V)): V {
  if (!(key in dict)) {
    if (typeof onmissing === "function") return (onmissing as (key: string) => V)(key);
    else return onmissing;
  }
  return dict[key];
}

export function ifDefined<T>(value: T | undefined, elseVal = null): T | null {
  return typeof value === "undefined" ? elseVal : value;
}

export function stripQuotes(str: string): string {
  str = str.trim();
  if (str.startsWith('"')) str = str.substring(1);
  if (str.endsWith('"')) str = str.substring(0, str.length - 1);
  return str;
}

export function trimmedSplit(value: string | null, delimiter: string): string[] {
  if (value == null) return [];
  return (value || "")
    .split(delimiter)
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

export function ArrayTimesN<T = number>(count: number, value: T): T[] {
  const out: T[] = [];
  for (let i = 0; i < count; i++) {
    out.push(value);
  }
  return out;
}

export function firstIndexOf<T>(
  items: ReadonlyArray<T>,
  cmpFunc: (t: T) => boolean,
  startIndex = 0,
  ensure = false,
): number {
  for (let i = startIndex; i < items.length; i++) {
    if (cmpFunc(items[i])) return i;
  }
  if (ensure) {
    throw new Error("Matching item not found");
  }
  return -1;
}

export const getCircularReplacer = () => {
  const seen = new WeakSet();
  return (key: string, value: unknown) => {
    if (typeof value === "object" && value !== null) {
      if (seen.has(value)) {
        return;
      }
      seen.add(value);
    }
    return value;
  };
};
