import latinSquare from "@quentinroy/latin-square";

// completely random shuffle
export function randomShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// given N items, a balanced (but random) latin square will be generated
// i.e. N rows of N items
// each row is pulled one by one...
// ...with new random latin squares generated if more than N rows needed
export function stratifiedShuffle<T>(items: T[]): T[] {
  if (!QUEUE.length) {
    QUEUE.push(...latinSquare(randomShuffle(items), true));
  }
  return QUEUE.pop()! as T[];
}
const QUEUE: unknown[][] = [];

console.log(
  latinSquare([1,2,3,4,5])
    .join("\n"),
);
