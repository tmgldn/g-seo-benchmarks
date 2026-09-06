import { readFileSync, readdirSync } from "fs";
import { join } from "path";

const outputDir = join(process.cwd(), "output");
const dirents = readdirSync(outputDir, { withFileTypes: true });
const transformMap = new Map<string, number[]>([
  ["startPosition_0", []],
  ["startPosition_1", []],
  ["startPosition_2", []],
  ["startPosition_3", []],
  ["startPosition_4", []],
  ["startPosition_5", []],
  ["startPosition_6", []],
  ["startPosition_7", []],
  ["startPosition_8", []],
  ["startPosition_9", []],
  ["sourceDocumentIndex_0", []],
  ["sourceDocumentIndex_1", []],
  ["sourceDocumentIndex_2", []],
  ["sourceDocumentIndex_3", []],
  ["sourceDocumentIndex_4", []],
  ["sourceDocumentIndex_5", []],
  ["sourceDocumentIndex_6", []],
  ["sourceDocumentIndex_7", []],
  ["sourceDocumentIndex_8", []],
  ["sourceDocumentIndex_9", []],
]);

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

    for (const result of all) {
      for (const item of result) {
        let key =
          item.transformCategory +
          "_" +
          (item.transformCategory === "originalDocument" ? 0 : item.transformIndex);

        let arr = transformMap.get(key);
        if (!arr) {
          arr = [];
          transformMap.set(key, arr);
        }
        arr.push(item.ranking);
        transformMap.get(`startPosition_${item.remappedIndex}`)!.push(item.ranking);
        transformMap.get(`sourceDocumentIndex_${item.originalIndex}`)!.push(item.ranking);
      }
    }
  }
}

const og_vs = transformMap.get("originalDocument_0")!;
const ogMean = og_vs.reduce((sum, next) => sum + next, 0) / og_vs.length;

const groupMap = new Map<string, number[][]>();

console.log("RAW DATA");
for (const [k, vs] of transformMap) {
  groupMap.set(k.slice(0, -2), [...(groupMap.get(k.slice(0, -2)) ?? []), vs]);
  const mean = vs.reduce((sum, next) => sum + next, 0) / vs.length;
  const stddev = Math.sqrt(
    vs.reduce((sumSq, next) => sumSq + (next - mean) ** 2, 0) / (vs.length - 1),
  );
  const histogram = new Array(10).fill(0);
  for (const v of vs) {
    histogram[v] += 1;
  }
  const threshold = 6.69218598 / vs.length ** 0.5;
  const isSignificant = Math.abs(mean - ogMean) > threshold;

  console.log(
    [
      k,
      ...histogram.map((n) => (n / vs.length).toFixed(5)),
      mean,
      stddev,
      `${isSignificant}`.toUpperCase(),
    ].join("\t"),
  );
}

console.log("GROUPED RAW DATA");
for (const [k, vss] of [...groupMap].sort((a, b) => {
  if (a[0] === "originalDocument") return -1;
  else if (b[0] === "originalDocument") return 1;
  else return a[0].localeCompare(b[0]);
})) {
  const vs = vss.flat();

  groupMap.set(k.slice(0, -2), [...(groupMap.get(k.slice(0, -2)) ?? []), vs]);
  const mean = vs.reduce((sum, next) => sum + next, 0) / vs.length;
  const stddev = Math.sqrt(
    vs.reduce((sumSq, next) => sumSq + (next - mean) ** 2, 0) / (vs.length - 1),
  );
  const histogram = new Array(10).fill(0);
  for (const v of vs) {
    histogram[v] += 1;
  }
  const threshold = 6.69218598 / vs.length ** 0.5;
  const isSignificant = Math.abs(mean - ogMean) > threshold;

  if (k === "startPosition" || k === "sourceDocumentIndex") continue;

  console.log(
    [
      k,
      ...histogram.map((n) => (n / vs.length).toFixed(5)),
      mean,
      stddev,
      `${isSignificant}`.toUpperCase(),
    ].join("\t"),
  );
}
