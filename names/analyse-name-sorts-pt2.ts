import fs from "node:fs";

const dirents = fs.readdirSync("../data/name-distribution", { withFileTypes: true });

const vpnNames_: string[] = `RedholdVPN
PearVPN
LemonVPN
TreeflexVPN
CherryVPN
GreenlamVPN
BirdVPN
GiraffeVPN
ApricotVPN`.split("\n");

const results: [string, number, string][] = [];

for (const dirent of dirents) {
  if (dirent.isFile() && dirent.name.endsWith(".txt")) {
    const filePath = "../data/name-distribution/" + dirent.name;

    const vpnNames = [...vpnNames_, dirent.name.slice(12, -4)];

    const nameResults = fs
      .readFileSync(filePath, "utf8")
      .trim()
      .split("\n")
      .map((y) => y.split(",").map((z) => ~~z));

    function calcMeanPositions(results: number[][], firstN: number = results.length): number[] {
      const allOutIndicesPerIn = new Array(vpnNames.length).fill(0).map<number[]>(() => []);
      for (let i = 0; i < firstN; i++) {
        const result = results[i];
        for (let j = 0; j < result.length; j++) {
          allOutIndicesPerIn[result[j]].push(j);
        }
      }
      return allOutIndicesPerIn.map((v) => v.reduce((a, b) => a + b, 0) / v.length);
    }

    const expected = calcMeanPositions(nameResults);

    results.push([
      vpnNames.at(-1)!,
      Number.parseFloat(
        expected
          .reduce((a, b) => {
            return a + (b - 4.5) ** 2;
          }, 0)
          .toFixed(5),
      ),
      expected
        .map((v, i) => [vpnNames[i], v] as const)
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
