import fs from "node:fs";

const lookup4 = new Map<number, number[]>();

fs.readFileSync("./input-baseline/sort.4.txt", "utf8")
  .trim()
  .split("\n")
  .forEach((y) => {
    const b = y.split(",").map((z) => ~~z);
    for (const [i, x] of b.entries()) {
      lookup4.set(x, [...(lookup4.get(x) ?? []), i]);
    }
  });

console.log("4");
console.log(
  [...lookup4]
    .map((x) => [x[0], x[1].reduce((a, b) => a + b, 0) / x[1].length])
    .sort((a, b) => a[1] - b[1])
    .map((pair) =>
      [
        pair[0].toString().padStart(2, "0"),
        pair[1].toFixed(2),
        Math.abs(pair[1] - 4.5).toFixed(2),
      ].join(" | "),
    )
    .join("\n"),
);

const lookup5 = new Map<number, number[]>();

fs.readFileSync("./input-baseline/sort.5.txt", "utf8")
  .trim()
  .split("\n")
  .forEach((y) => {
    const b = y.split(",").map((z) => ~~z);
    for (const [i, x] of b.entries()) {
      lookup5.set(x, [...(lookup5.get(x) ?? []), i]);
    }
  });

console.log("5");
console.log(
  [...lookup5]
    .map((x) => [x[0], x[1].reduce((a, b) => a + b, 0) / x[1].length])
    .sort((a, b) => a[1] - b[1])
    .map((pair) =>
      [
        pair[0].toString().padStart(2, "0"),
        pair[1].toFixed(2),
        Math.abs(pair[1] - 4.5).toFixed(2),
      ].join(" | "),
    )
    .join("\n"),
);
