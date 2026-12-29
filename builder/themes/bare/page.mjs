// The bare theme on a render lane (builder/theme.mjs, page).

import { escapeMarkupAndQuotes } from "../../escape.mjs";

// The page's address on the website, which only the online tree states: the
// offline tree names the website in no link of its own.
const canonical = (page) => `<link rel="canonical" href="${escapeMarkupAndQuotes(page.seoCanonical ?? "")}">\n`;

export default {
  html(page, site) {
    const lang = String(site.config.lang ?? "en");
    return (
      `<!DOCTYPE html>\n` +
      `<html lang="${escapeMarkupAndQuotes(lang)}">\n` +
      `<head>\n` +
      `<meta charset="UTF-8">\n` +
      `<meta name="viewport" content="width=device-width, initial-scale=1">\n` +
      // Escaped already, as every seo title is (seo.mjs).
      `<title>${page.seoFullTitle ?? ""}</title>\n` +
      (page.seoDescription
        ? `<meta name="description" content="${escapeMarkupAndQuotes(page.seoDescription)}">\n`
        : "") +
      `</head>\n` +
      `<body>\n` +
      `<main>\n` +
      `${page.renderedContent}\n` +
      `</main>\n` +
      `</body>\n` +
      `</html>\n`
    );
  },

  online: (html, page) => html.replace("</head>\n", () => `${canonical(page)}</head>\n`),
};
