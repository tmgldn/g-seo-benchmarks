import fs from "node:fs";

const dirents = fs.readdirSync("./data/dataset-development/perms/", { withFileTypes: true });

const results: [string, number, string][] = [];

for (const dirent of dirents) {
  if (dirent.isFile() && dirent.name.endsWith(".txt")) {
    const filePath = "./data/dataset-development/perms/" + dirent.name;

    const allResults = fs
      .readFileSync(filePath, "utf8")
      .trim()
      .split("\n")
      .map((y) => y.split(",").map((z) => ~~z));

    function calcMeanPositions(results_: number[][]): Map<number, number> {
      const indices = dirent.name
        .slice(6, -4)
        .split("_")
        .map((n) => ~~n);
      const allOutIndicesPerIn = new Array(13).fill(0).map<number[]>(() => []);
      for (let i = 0; i < results_.length; i++) {
        const result = results_[i];
        for (let j = 0; j < result.length; j++) {
          allOutIndicesPerIn[indices[result[j]]].push(j);
        }
      }
      const map = new Map<number, number>();
      for (const [i, x] of allOutIndicesPerIn.entries()) {
        if (x.length) {
          map.set(i, x.reduce((a, b) => a + b, 0) / x.length);
        }
      }
      return map;
    }

    const expected = calcMeanPositions(allResults);

    results.push([
      dirent.name.slice(6, -4),
      Number.parseFloat(
        [...expected.values()]
          .reduce((a, b) => {
            return a + (b - 4.5) ** 2;
          }, 0)
          .toFixed(5),
      ),
      [...expected.entries()]
        .sort((a, b) => {
          return a[1] - b[1];
        })
        .map((x) => x[1].toFixed(2) + " " + x[0])
        .join("\n"),
    ]);
  }
}

for (const result of results.sort((a, b) => a[1] - b[1])) {
  console.log(result);
}
