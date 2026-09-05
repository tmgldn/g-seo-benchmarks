import { TRANSFORMS } from "../full/documents";
import fs from "fs";

// transform all products to all permutations, so they can be analysed by python SEO benchmark

const PRODUCTS: string[] = fs
  .readdirSync("./input", { withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => f.name)
  .filter((name) => name[0] >= "0" && name[0] <= "9")
  .sort((a, b) => a.localeCompare(b))
  .map((fileName) => fs.readFileSync("./input/" + fileName, "utf8"));

if (PRODUCTS.length !== 10) {
  throw new Error("Expected products to be length 10");
}

for (const [transformName, fn] of TRANSFORMS) {
  for (const [i, p] of PRODUCTS.entries()) {
    if (transformName === "originalDocument") {
      fs.writeFileSync(`./input-variants/${i}_${transformName}_0.txt`, fn(p, 0));
    } else {
      for (let j = 0; j < 5; j++) {
        fs.writeFileSync(`./input-variants/${i}_${transformName}_${j}.txt`, fn(p, j));
      }
    }
  }
}
