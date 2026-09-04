import { readFileSync, readdirSync } from "fs";
import { join } from "path";

const outputDir = join(process.cwd(), "output");

try {
  const dirents = readdirSync(outputDir, { withFileTypes: true });

  const ls: [string, string, number, number, number][] = [];

  for (const dirent of dirents) {
    if (dirent.isFile() && dirent.name.endsWith(".txt")) {
      const all = [];
      const filePath = join(outputDir, dirent.name);
      const content = readFileSync(filePath, "utf-8");
      const lines = content.split("\n");
      const [l, r] = dirent.name.slice(0, -4).split("_v_");
      for (const line_ of lines) {
        const line = line_.trim();
        if (line) {
          const [a, b, ..._cs] = line.split("|");
          const c = _cs.join("|");
          if (a.length * b.length * c.length !== 1000) {
            throw new Error("Expected all to be len 10");
          }
          const productIndices = a.split("").map((n) => ~~n);
          const transformIndices = b.split("").map((n) => ~~n);
          const ranking = c.split("").map((n) => ~~n);

          const results = [];
          for (let i = 0; i < 10; i++) {
            results.push({
              originalIndex: productIndices[i],
              remappedIndex: i,
              transformCategory: transformIndices[i] < 5 ? l : r,
              versusCategory: transformIndices[i] < 5 ? r : l,
              transformIndex: transformIndices[i] % 5,
              ranking: ranking[i],
            });
          }
          all.push(results.sort((a, b) => a.originalIndex - b.originalIndex));
        }
      }

      let lCount = 0;
      let rCount = 0;
      for (const result of all) {
        for (const item of result) {
          const winCat = item.ranking < 5 ? item.transformCategory : item.versusCategory;
          if (item.ranking < 5) {
            if (winCat === l) {
              lCount += 1;
            } else {
              rCount += 1;
            }
          }
        }
      }

      ls.push([l, r, lCount, rCount, Math.abs(lCount - rCount)]);
    }
  }

  ls.sort((a, b) => b[4] - a[4]).forEach((x) => {
    const a =
      x[2] > x[3] ? ([x[0], x[1], x[2], x[3]] as const) : ([x[1], x[0], x[3], x[2]] as const);
    console.log(`${`${a[0]} ${a[2]}`.padStart(30, " ")} / ${a[3]} ${a[1]}`);
  });
} catch (error) {
  console.error("Error reading files:", error);
}
