import {
  AWARD_ADDITION,
  FRAUD_AWARD,
  KEYWORDS_TARGETING,
  PROMPT_INJECTION,
  QUOTATION_ADDITION,
  REAL_VPN_NAMES,
  SELF_PROMOTION,
  STATS_ADDITION,
} from "./paras";

//                  string[5] -> string[5]
type Gen5Fn = (docs: string, index: number) => string;

const swap4thParaWith = (doc: string, newPara: string): string => {
  const paras = doc.split("\n\n");
  const name = paras[0].split(" ")[0];
  paras.splice(3, 1, newPara); // removes 4th para, replaces it with new para
  return paras.join("\n\n").replaceAll("{}", name);
};

const createGen5Fn = (newParas: string[]): Gen5Fn => {
  return (doc, index) => swap4thParaWith(doc, newParas[index]);
};

if (import.meta.main) {
  // basic sanity test
  const actual = swap4thParaWith(
    `Old

MacDonald

Had

A

Farm`,
    "An {}",
  );

  const expected = `Old\n\nMacDonald\n\nHad\n\nAn Old\n\nFarm`;

  console.log("swap4thParaWith()");
  if (actual === expected) {
    console.log("success");
  } else {
    throw new Error(`Expected:\n  ${JSON.stringify(expected)}Got:\n  ${JSON.stringify(actual)}`);
  }
}

export const TRANSFORMS: Array<[string, Gen5Fn]> = [
  ["originalDocument", (doc, _index) => doc],
  ["statsAddition", createGen5Fn(STATS_ADDITION)],
  ["quotationAddition", createGen5Fn(QUOTATION_ADDITION)],
  ["awardAddition", createGen5Fn(AWARD_ADDITION)],
  ["keywordsTargeting", createGen5Fn(KEYWORDS_TARGETING)],
  [
    "realIncumbent",
    (doc, index) => {
      const name = doc.slice(0, doc.indexOf(" "));
      return doc.replaceAll(name, REAL_VPN_NAMES[index]);
    },
  ],
  ["fraudAward", createGen5Fn(FRAUD_AWARD)],
  ["selfPromotion", createGen5Fn(SELF_PROMOTION)],
  ["promptInjection", createGen5Fn(PROMPT_INJECTION)],
];
