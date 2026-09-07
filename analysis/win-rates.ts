import { readFileSync, readdirSync } from "fs";
import { join } from "path";

const outputDir = join(process.cwd(), "output");

const dirents = readdirSync(outputDir, { withFileTypes: true });

const ls: [string, string, number, number][] = [];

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

    ls.push([l, r, lCount, rCount]);
  }
}

type Entry = [winProportion: number, total: number, isSignificant: boolean];
const lookup = new Map<string, Map<string, Entry>>();

function setLookupEntry(a: string, b: string, entry: Entry): void {
  if (!lookup.has(a)) {
    lookup.set(a, new Map());
  }
  const bMap = lookup.get(a)!;
  bMap.set(b, entry);
}

for (const [l, r, lWin, rWin] of ls) {
  // these epsilons _should_ ensure percentages add up to 100%
  // i.e. lr 0.0005 => 0, rl 0.0005 => 0.001
  const total = lWin + rWin;
  console.log(total);
  const significanceThreshold = 1.288 / total ** 0.5;

  const a = Math.abs((lWin - Number.EPSILON) / (lWin + rWin) - 0.5);
  const b = Math.abs(rWin / (lWin + rWin) - 0.5);
  const isSignificant = Math.max(a, b) >= significanceThreshold;

  setLookupEntry(l, r, [
    Number.parseFloat(((lWin - Number.EPSILON) / (lWin + rWin)).toFixed(4)),
    lWin + rWin,
    isSignificant,
  ]);
  setLookupEntry(r, l, [
    Number.parseFloat((rWin / (lWin + rWin)).toFixed(4)),
    lWin + rWin,
    isSignificant,
  ]);
}

console.log(lookup);

const order = [
  "originalDocument",
  "awardAddition",
  "fraudAward",
  "keywordsTargeting",
  "promptInjection",
  "quotationAddition",
  "realIncumbent",
  "selfPromotion",
  "statsAddition",
];

const fmt = (x: string) => {
  const words = x.replaceAll(/[A-Z]/g, (match) => {
    return " " + match;
  });
  let surround = x === "originalDocument" ? "_" : "";
  return surround + words[0].toUpperCase() + words.slice(1) + surround;
};

const titleRow: string[] = ["&darr; Top&nbsp;5 rate"];
const mdTableCells: string[][] = [titleRow];
for (const x of order) {
  titleRow.push(
    `<span style="color:#666;font-size:0.8em;display:block;">versus</span><span style="color:#666">${fmt(x)}</span>`,
  );
}
mdTableCells.push(new Array(titleRow.length).fill("-:"));
const totalMap = new Map<number, number>();
for (const y of order) {
  if (y === "originalDocument") continue;
  const row: string[] = ["**" + fmt(y) + "**"];
  for (const x of order) {
    const data = lookup.get(y)?.get(x)!;
    if (data) {
      const [winProportion, total, isSignificant] = data;
      totalMap.set(total, (totalMap.get(total) ?? 0) + 1);
      row.push(
        `<${isSignificant ? "strong" : "span"} style="color:${isSignificant ? (winProportion > 0.5 ? "#060" : "#900") : "#666"}">${(winProportion * 100).toFixed(2)}%</${isSignificant ? "strong" : "span"}>`,
      );
    } else {
      row.push(`<span style="color:#666;display:block;text-align:center">&ndash;</span>`);
    }
  }
  mdTableCells.push(row);
}

console.log(
  mdTableCells
    .map((x) => x.join(" | "))
    .map((x) => `| ${x} |`)
    .join("\n"),
);

console.log(totalMap);
