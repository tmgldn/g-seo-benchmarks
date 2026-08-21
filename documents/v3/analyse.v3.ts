import fs from "node:fs";

const lookup = new Map<number, number[]>();

<<<<<<< HEAD
fs.readFileSync("./data/perms5.txt", "utf8")
=======
fs.readFileSync("./data/dataset-development/addition-stability/ranks.txt", "utf8")
>>>>>>> 9de908930534e63b18d2d0d3842d8fcbd31dad23
  .trim()
  .split("\n")
  .forEach((y) => {
    // const [a_, b_] = y.split("|");
    // const a = a_.split("_").map((z) => ~~z);
    // const b = b_.split(",").map((z) => ~~z);
    const b = y.split(",").map((z) => ~~z);
    for (const [i, x] of b
      // .map((i) => a[i])
      .entries()) {
      lookup.set(x, [...(lookup.get(x) ?? []), i]);
    }
  });

console.log(
  [...lookup]
    .map((x) => [x[0], x[1].reduce((a, b) => a + b, 0) / x[1].length])
    .sort((a, b) => a[1] - b[1])
    .map((pair) =>
      [
        pair[0].toString().padStart(2, "0"),
        pair[1].toFixed(5),
        Math.abs(pair[1] - 4.5).toFixed(5),
      ].join(" | "),
    )
    .join("\n"),
);
