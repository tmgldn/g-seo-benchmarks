import OpenAI from "openai";
import fs from "fs";
import { stratifiedShuffle } from "../lib/random";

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
  .readdirSync("./input", { withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => f.name)
  .filter((name) => name[0] >= "0" && name[0] <= "9")
  .sort((a, b) => a.localeCompare(b))
  .map((name) => fs.readFileSync("./input/" + name, "utf8"))
  .map((file) => {
    const lines = file.split("\n\n");
    lines.splice(3, 1);
    return lines.join("\n\n");
  });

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

let count = 0;
const target = 8935; // threshold for 99% chance all within 0.1 of actual mean position
let startTime = -1;
while (true) {
  const shuffle = METHOD(new Array(products.length).fill(0).map((_, index) => index));
  const finalOrder = (await sortProducts(shuffle.map((index) => products[index]))).map(
    (sIndex) => shuffle[sIndex],
  );
  fs.appendFileSync("sort.txt", finalOrder.join(",") + "\n");
  count += 1;
  if (startTime < 0) {
    startTime = Date.now();
  } else {
    const timePerRun = (Date.now() - startTime) / (count - 1);
    const timeLeft = timePerRun * Math.max(0, target - count);
    const hoursLeft = Math.floor(timeLeft / (1000 * 60 * 60));
    const minutesLeft = Math.floor((timeLeft - hoursLeft * 1000 * 60 * 60) / (1000 * 60));
    const timeLeftStr = timeLeft
      ? `${hoursLeft}h${minutesLeft.toString().padStart(2, "0")}m left`
      : "DONE";
    console.log(
      `${count.toString().padStart(target.toString().length, " ")}/${target} | ${timeLeftStr}`,
    );
  }
}
