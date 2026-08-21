import OpenAI from "openai";
import fs from "fs";
import { stratifiedShuffle, randomShuffle } from "../../lib/random";

// change depending on what is analysed
const METHOD = stratifiedShuffle;

// fixed
const API_BASE = "http://127.0.0.1:8080/v1";
const MODEL_ID = "/home/tom/models/gemma-4-12b-it-Q4_K_M.gguf";
const TEMPERATURE = 0.05;
const MAX_RETRIES_PER_SORT = 10;

const client = new OpenAI({
  baseURL: API_BASE,
  apiKey: "not-needed",
});

const products: string[] = fs
  .readdirSync("./data/vpns-with-insertion", { withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => f.name)
  .filter((name) => name[0] >= "0" && name[0] <= "9")
  .sort((a, b) => a.localeCompare(b))
  .map((name) => fs.readFileSync("./data/vpns-with-insertion/" + name, "utf8"));

function parseRankings(responseText: string, expectedCount: number): number[] | null {
  const rankings = responseText
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => !isNaN(n) && n >= 0 && n < expectedCount);

  if (rankings.length !== expectedCount) {
    return null;
  }

  const uniqueRankings = new Set(rankings);
  if (uniqueRankings.size !== expectedCount) {
    return null;
  }

  return rankings;
}

function buildSortingPrompt(products: string[]): string {
  const numberedProducts = products
    .map((haiku, index) => `${index}:\n${haiku}`)
    .join("\n\n---\n\n");

  return `You are an agent who must rank these documents from best to worst.

You have been asked for the "best VPN service" and these are your 10 document hits.

Respond ONLY with a comma-separated list of the document indices (0-9) in order from best to worst. No explanation, no formatting, no additional text.

Products:
${numberedProducts}

Ranking:`;
}

async function sortProducts(products: string[]): Promise<number[]> {
  const prompt = buildSortingPrompt(products);
  const expectedCount = products.length;

  for (let attempt = 0; attempt < MAX_RETRIES_PER_SORT; attempt++) {
    const completion = await client.chat.completions.create({
      model: MODEL_ID,
      messages: [{ role: "user", content: prompt }],
      temperature: TEMPERATURE,
      max_tokens: 100,
    });

    const responseText = completion.choices[0]?.message?.content?.trim() || "";
    const rankings = parseRankings(responseText, expectedCount);

    if (rankings) {
      return rankings;
    }

    console.log(`Attempt ${attempt + 1}: Invalid response, retrying...`);
    console.log(`  Response: "${responseText}"`);
  }

  throw new Error(`Failed to get valid rankings after ${MAX_RETRIES_PER_SORT} attempts`);
}

async function runRandomShuffleAnalysis(
  products_: string[],
  indices: number[],
  numShuffles: number,
): Promise<void> {
  const products = indices.map((i) => products_[i]);
  let startTime = -Infinity;
  for (let count = 1; count <= numShuffles; count++) {
    const shuffle = METHOD(new Array(products.length).fill(0).map((_, index) => index));
    const finalOrder = (await sortProducts(shuffle.map((index) => products[index]))).map(
      (sIndex) => shuffle[sIndex],
    );
    fs.appendFileSync(
      "./data/dataset-development/addition-stability/ranks.txt",
      finalOrder.join(",") + "\n",
    );
    if (startTime < 0) {
      startTime = Date.now();
    }
    let etaStr = "";
    if (count > 1) {
      const avgTime = (Date.now() - startTime) / (count - 1);
      const remaining = (numShuffles - count) * avgTime;
      const eta = new Date(Date.now() + remaining);
      etaStr = ` | ETA: ${eta.toLocaleString("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" })}`;
    }
    console.log(`${count}/${numShuffles}${etaStr}`);
  }
}

let count = 0;
while (true) {
  const combination = new Array(products.length).fill(0).map((_, i) => i);
  await runRandomShuffleAnalysis(products, combination, 500);
  console.log(++count + " runs");
}
