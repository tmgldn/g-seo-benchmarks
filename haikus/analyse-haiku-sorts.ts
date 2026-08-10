import fs from "node:fs";
import { randomShuffle } from "../lib/random";

const dateStr = "2026-07-20";

const randomResults = fs
  .readFileSync(`./data/ranks-random-${dateStr}.txt`, "utf8")
  .trim()
  .split("\n")
  .map((y) => y.split(",").map((z) => ~~z));

const latinResults = fs
  .readFileSync(`./data/ranks-latin-${dateStr}.txt`, "utf8")
  .trim()
  .split("\n")
  .map((y) => y.split(",").map((z) => ~~z));

// ---

function calcError(a: number[], b: number[]) {
  let meanSquareError = 0;
  for (let i = 0; i < a.length; i++) {
    meanSquareError += (a[i] - b[i]) ** 2;
  }
  return meanSquareError;
}

function calcMeanPositions(results: number[][], firstN: number = results.length): number[] {
  const meanPositions = new Array(results[0].length).fill(0);
  for (let i = 0; i < firstN; i++) {
    const result = results[i];
    for (let j = 0; j < result.length; j++) {
      meanPositions[j] += result[j];
    }
  }
  return meanPositions.map((v) => v / firstN);
}

function printAnalysis(data: number[][], filePath: string) {
  const lines: [number, string][] = [];
  for (let i = 0; i < data.length; i++) {
    const n = i + 1;
    let sum = 0;
    for (const result of data[i]) {
      sum += result;
    }
    lines.push([n, (sum / data[i].length).toFixed(5)]);
  }
  const str = lines.map((line) => line.join("\t")).join("\n");
  // console.log(str);
  fs.writeFileSync(filePath, str);
}

const expected = calcMeanPositions(randomResults);

const RUNS = 250;

const randomFilePath = `./data/ranks-random-${dateStr}-x${RUNS}.json`;
let randomSampleResults: number[][] = new Array(randomResults.length).fill(0).map(() => []);
if (fs.existsSync(randomFilePath)) {
  console.log(`Using existing ${randomFilePath}`);
  randomSampleResults = JSON.parse(fs.readFileSync(randomFilePath, "utf8"));
} else {
  // random
  for (let shuffleCount = RUNS; shuffleCount > 0; shuffleCount--) {
    const shuffledResults = randomShuffle(randomResults);
    for (let sampleSize = 1; sampleSize <= shuffledResults.length; sampleSize++) {
      randomSampleResults[sampleSize - 1].push(
        Number.parseFloat(
          calcError(calcMeanPositions(shuffledResults, sampleSize), expected).toFixed(5),
        ),
      );
    }
    console.log("random", shuffleCount);
  }
  fs.writeFileSync(randomFilePath, JSON.stringify(randomSampleResults));
}
printAnalysis(randomSampleResults, `./data/ranks-random-${dateStr}-x${RUNS}.tsv`);

const latinFilePath = `./data/ranks-latin-${dateStr}-x${RUNS}.json`;
let latinSampleResults: number[][] = new Array(latinResults.length).fill(0).map(() => []);
if (fs.existsSync(latinFilePath)) {
  console.log(`Using existing ${latinFilePath}`);
  latinSampleResults = JSON.parse(fs.readFileSync(latinFilePath, "utf8"));
} else {
  // stratified latin square
  const latinResultsGrouped = new Array(Math.floor(latinResults.length / 10))
    .fill(0)
    .map((_, i) => latinResults.slice(i * 10, (i + 1) * 10));
  for (let shuffleCount = RUNS; shuffleCount > 0; shuffleCount--) {
    const shuffledResults = randomShuffle(latinResultsGrouped).flatMap((group) =>
      randomShuffle(group),
    );

    for (let sampleSize = 1; sampleSize <= shuffledResults.length; sampleSize++) {
      latinSampleResults[sampleSize - 1].push(
        Number.parseFloat(
          calcError(calcMeanPositions(shuffledResults, sampleSize), expected).toFixed(5),
        ),
      );
    }
    console.log("latin", shuffleCount);
  }
  fs.writeFileSync(latinFilePath, JSON.stringify(latinSampleResults));
}
printAnalysis(latinSampleResults, `./data/ranks-latin-${dateStr}-x${RUNS}.tsv`);
