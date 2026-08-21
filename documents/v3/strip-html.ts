/**
 * This cli script is used on downloaded html files (such as those from landing pages of vpn websites)
 * to turn them into something that can fit in an LLM's context, to allow it to summarise
 */

import fs from "node:fs";
import { JSDOM } from "jsdom";
import html2pug from "html2pug";

if (process.argv.length < 3) {
  console.log("pass in file path");
  process.exit(1);
}

const html = fs.readFileSync("./data/vpns/" + process.argv[2], "utf8");
const dom = new JSDOM(
  html.replaceAll(/<script(.|\n)*?(?:<\/script>)/g, "").replaceAll(/<!--(.|\n)*?(?:-->)/g, ""),
);
const document = dom.window.document;

[...document.querySelectorAll("script, style")].map((el) => el.remove());

const keepSet = new Set(["BR", "HR"]);

// remove attrs and empty els
[...document.querySelectorAll("*")].reverse().forEach((element) => {
  if (!element.children.length) {
    if (!keepSet.has(element.tagName)) {
      if (element.textContent.trim().length === 0) {
        element.remove();
      }
    }
  }
  Array.from(element.attributes).forEach((attr) => element.removeAttribute(attr.name));
});

// remove redundant extra layers of els div>div>span,span -> div>span,span
[...document.querySelectorAll("*")].reverse().forEach((element) => {
  // Skip body, head, html, and elements with attributes (though you've already removed all attributes)
  if (element.tagName === "BODY" || element.tagName === "HEAD" || element.tagName === "HTML") {
    return;
  }

  // If the parent is the same tag type and has no other children, merge them
  const parent = element.parentElement;
  if (parent && parent.tagName === element.tagName && parent.children.length === 1) {
    parent.replaceWith(...parent.children);
  }
});

fs.writeFileSync(
  "./data/vpns2/" + process.argv[2].slice(0, -5) + ".small.pug",
  html2pug(
    (document.querySelector("body")?.innerHTML || "")
      .replaceAll(/>\s+/g, ">")
      .replaceAll(/\s+</g, "<"),
    { tabs: true, fragment: true },
  ),
);
