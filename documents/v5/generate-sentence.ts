import { faker } from "@faker-js/faker";

const ARTICLES = ["the"];
function Art(): string {
  return ARTICLES[Math.floor(Math.random() * ARTICLES.length)];
}
const Adj = () => faker.company.buzzAdjective();
const Noun = () => faker.company.buzzNoun();
const Verb = () => faker.company.buzzVerb();
const Adv = () => faker.word.adverb();
const Prep = () => faker.word.preposition();

// Each template produces a sentence of 10 words
const templates: (() => Array<() => string>)[] = [
  () => [Adv, Art, Adj, Noun, Verb, Art, Noun, Prep, Art, Noun],
  () => [Art, Adj, Adj, Noun, Verb, Art, Noun, Prep, Art, Noun],
  () => [Art, Adj, Noun, Prep, Art, Adj, Noun, Verb, Adv, Adv],
  () => [Art, Adj, Noun, Verb, Adv, Prep, Art, Adj, Noun, Adv],
];

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// This function provides some of the most painful buzz marketing sentences I've ever seen.
export function generateMarketingSentence(): string {
  const template = templates[Math.floor(Math.random() * templates.length)];

  return (
    capitalise(
      template()
        .map((fn) => fn())
        .join(" "),
    ) + "."
  );
}
