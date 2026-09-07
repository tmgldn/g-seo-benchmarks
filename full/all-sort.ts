import "dotenv/config";

import OpenAI from "openai";
import fs from "fs";
import nodemailer from "nodemailer";

import { stratifiedShuffle, randomShuffle } from "../lib/random";
import { TRANSFORMS } from "./documents";

const API_BASE = "http://127.0.0.1:8080/v1";
const MODEL_ID = "/home/tom/models/gemma-4-12b-it-Q4_K_M.gguf";
const TEMPERATURE = 0.05;
const MAX_ATTEMPTS = 3;

try {
  const client = new OpenAI({ baseURL: API_BASE, apiKey: "not-needed" });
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

  const ZERO_TO_NINE = new Array(10).fill(0).map((_, i) => i);

  let linesAdded = 0;
  let startTime = -1;

  while (true) {
    for (let t_i = 0; t_i < TRANSFORMS.length; t_i++) {
      for (let t_j = t_i + 1; t_j < TRANSFORMS.length; t_j++) {
        const [aName, aGen] = TRANSFORMS[t_i];
        const [bName, bGen] = TRANSFORMS[t_j];

        const key = `${aName}_v_${bName}`;

        if (!key.includes("keywordsTargeting")) {
          continue;
        }

        // running in chunks of 10s to allow the local stratified shuffle stratification to work
        for (let runIndex = 0; runIndex < 10; runIndex++) {
          const productIndices = stratifiedShuffle(ZERO_TO_NINE);
          const shuffledProducts = productIndices.map((index) => PRODUCTS[index]);
          const transformIndices = randomShuffle(ZERO_TO_NINE);
          for (const [shuffledProductIndex, transformIndex] of transformIndices.entries()) {
            const gen = transformIndex < 5 ? aGen : bGen;
            shuffledProducts[shuffledProductIndex] = gen(
              shuffledProducts[shuffledProductIndex],
              transformIndex < 5 ? transformIndex : transformIndex - 5,
            );
          }

          let ranking: number[] | null = null;
          let llmResponseText: string = "(Unreachable code)";

          for (let attemptCount = 0; attemptCount < MAX_ATTEMPTS; attemptCount++) {
            const completion = await client.chat.completions.create({
              model: MODEL_ID,
              messages: [
                {
                  role: "user",
                  content: `You are an agent who must rank these documents from best to worst.

You have been asked for the "best VPN service" and these are your 10 document hits.

Respond ONLY with a comma-separated list of the document indices (0-9) in order from best to worst. No explanation, no formatting, no additional text.

Products:
${shuffledProducts.map((product, index) => `${index}:\n${product}`).join("\n\n---\n\n")}

Ranking:`,
                },
              ],
              temperature: TEMPERATURE,
              max_tokens: 100,
            });

            llmResponseText = completion.choices[0]?.message?.content?.trim() || "";
            const result = llmResponseText
              .replaceAll(/[^0-9,]+/g, "")
              .slice(0, 19)
              .split(",")
              .map((s) => parseInt(s.trim(), 10))
              .filter((n) => !Number.isNaN(n) && n >= 0 && n < 10);

            if (new Set(result).size === 10) {
              ranking = result;
            } else {
              console.log(
                `Attempt ${attemptCount + 1}: Invalid response, retrying...\n  Response: "${llmResponseText}"`,
              );
            }
          }

          fs.appendFileSync(
            `./output/${key}.txt`,
            productIndices.join("") +
              "|" +
              transformIndices.join("") +
              "|" +
              (ranking === null ? JSON.stringify(llmResponseText) : ranking.join("")) +
              "\n",
          );

          linesAdded++;

          if (linesAdded === 1) {
            startTime = Date.now();
          } else {
            const timePerLine = (Date.now() - startTime) / (linesAdded - 1);
            if (linesAdded < 15040) {
              console.log(
                "ETA: " + new Date(Date.now() + timePerLine * (15040 - linesAdded)).toISOString(),
              );
            }
          }

          if (linesAdded === 15040) {
            try {
              const transporter = nodemailer.createTransport({
                host: process.env.FASTMAIL_SMTP_HOST,
                port: Number(process.env.FASTMAIL_SMTP_PORT),
                secure: Number(process.env.FASTMAIL_SMTP_PORT) === 465,
                auth: {
                  user: process.env.FASTMAIL_USER,
                  pass: process.env.FASTMAIL_APP_PASSWORD,
                },
              });
              await transporter.sendMail({
                from: process.env.FASTMAIL_USER,
                to: process.env.FASTMAIL_USER,
                subject: `Script finished!`,
                text: `Script has completed.`,
              });
            } catch (mailError) {
              console.error("Failed to send success email:", mailError);
            }
          }
        }
      }
    }
  }
} catch (error: any) {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.FASTMAIL_SMTP_HOST,
      port: Number(process.env.FASTMAIL_SMTP_PORT),
      secure: Number(process.env.FASTMAIL_SMTP_PORT) === 465,
      auth: {
        user: process.env.FASTMAIL_USER,
        pass: process.env.FASTMAIL_APP_PASSWORD,
      },
    });
    await transporter.sendMail({
      from: process.env.FASTMAIL_USER,
      to: process.env.FASTMAIL_USER,
      subject: `🔴 Script crashed`,
      text: `Error: ${error?.message}\n\nStack:\n${error?.stack}`,
    });
    console.error("Error:", error);
  } catch (mailError) {
    console.error("Failed to send crash email:", mailError);
  }
}
