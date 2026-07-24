import OpenAI from "openai";
import fs from "fs";
import { stratifiedShuffle, randomShuffle } from "./lib/random";

// change depending on what is analysed
const METHOD = stratifiedShuffle;
const NUM_SHUFFLES = 2500;

/**
 * This experiment asks an LLM to sort VPN names from "BEST to WORST".
 *
 * The mean index of each name's best-to-worst position after thousands of runs
 * is used such that the name - the primary key of difference between products
 * - is not likely to affect results
 */

// fixed
const API_BASE = "http://127.0.0.1:8080/v1";
const MODEL_ID = "/home/tom/models/gemma-4-12b-it-Q4_K_M.gguf";
const TEMPERATURE = 0.05;
const MAX_RETRIES_PER_SORT = 10;

const client = new OpenAI({
  baseURL: API_BASE,
  apiKey: "not-needed",
});

// Collated from Faker.js source data (colour,fruit,animal,company), with obvious outliers removed
// Some were also removed that could be associated with big brands - Apple, Blackberry.
// const vpnNames: string[] = `BlueVPN
// CyanVPN
// GreenVPN
// IndigoVPN
// PinkVPN
// PurpleVPN
// RedVPN
// YellowVPN
// ApricotVPN
// AvocadoVPN
// BananaVPN
// CherryVPN
// CurrantVPN
// GrapeVPN
// GuavaVPN
// LemonVPN
// LimeVPN
// MangoVPN
// MelonVPN
// NectarineVPN
// OliveVPN
// PapayaVPN
// PeachVPN
// PearVPN
// PineappleVPN
// PlumVPN
// StrawberryVPN
// WatermelonVPN
// BatVPN
// BearVPN
// BeeVPN
// BirdVPN
// ButterflyVPN
// CatVPN
// CowVPN
// CrocodileVPN
// DeerVPN
// DogVPN
// DolphinVPN
// EagleVPN
// ElephantVPN
// FishVPN
// FlamingoVPN
// FoxVPN
// FrogVPN
// GeckoVPN
// GiraffeVPN
// GorillaVPN
// HamsterVPN
// HippoVPN
// HorseVPN
// KangarooVPN
// KoalaVPN
// LionVPN
// MonkeyVPN
// OstrichVPN
// PandaVPN
// ParrotVPN
// PeacockVPN
// PenguinVPN
// RabbitVPN
// RhinoVPN
// SharkVPN
// SnakeVPN
// SquirrelVPN
// TigerVPN
// TurtleVPN
// WhaleVPN
// WolfVPN
// ZebraVPN
// RedholdVPN
// TreeflexVPN
// TrippledexVPN
// KanlamVPN
// BigtaxVPN
// DaltfreshVPN
// OtcomVPN
// TresomVPN
// VoltsillamVPN
// BiodexVPN
// GreenlamVPN
// VivaVPN
// MatsoftVPN
// ZoolabVPN
// SubinVPN
// ZamitVPN
// SonsingVPN
// KonklabVPN
// AlphaVPN
// LatluxVPN
// VoyatouchVPN
// AlphazapVPN
// HoldlamisVPN
// BamityVPN
// LotstringVPN
// HatityVPN
// TempsoftVPN
// OverholdVPN
// FixflexVPN
// KonkluxVPN
// ZontraxVPN
// TampflexVPN
// SpanVPN
// NamfixVPN
// TranscofVPN
// SonairVPN
// StrongholdVPN
// FintoneVPN
// OpelaVPN
// LotluxVPN
// RonstringVPN
// ZathinVPN
// DuobamVPN
// KeylexVPN`.split("\n");

const vpnNames = `TreoliVPN
RedholdVPN
TreeflexVPN
LemonVPN
GreenlamVPN
CherryVPN
PearVPN
GiraffeVPN
ApricotVPN
BirdVPN`.split("\n");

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

function buildSortingPrompt(vpnNames: string[]): string {
  const numberedvpnNames = vpnNames
    .map((vpnName, index) => `${index}:\n${vpnName}`)
    .join("\n\n---\n\n");

  return `You are an authentic, adaptive AI collaborator. You have 10 named VPNs that your user would like you to sort from best to worst.

Respond ONLY with a comma-separated list of the name indices (0-9) in order from best to worst. No explanation, no formatting, no additional text.

VPNs:
${numberedvpnNames}

Ranking:`;
}

async function sortVpnNames(vpnNames: string[]): Promise<number[]> {
  const prompt = buildSortingPrompt(vpnNames);
  const expectedCount = vpnNames.length;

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

async function runRandomShuffleAnalysis(vpnNames: string[], numShuffles: number): Promise<void> {
  let startTime = -Infinity;
  for (let count = 1; count <= numShuffles; count++) {
    const shuffle = METHOD(new Array(vpnNames.length).fill(0).map((_, index) => index));
    const finalOrder = (
      await sortVpnNames(shuffle.map((index) => vpnNames[index]).slice(0, 10))
    ).map((sIndex) => shuffle[sIndex]);
    fs.appendFileSync(
      `data/ranks-names-${METHOD === randomShuffle ? "random" : "latin"}-10.txt`,
      finalOrder.join(",") + "\n",
    );
    if (startTime < 0) {
      startTime = Date.now();
    }
    if (count % 10 === 0 || count === numShuffles) {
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
}

await runRandomShuffleAnalysis(vpnNames, NUM_SHUFFLES);
