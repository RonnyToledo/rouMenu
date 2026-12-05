import sanitizeHtml from "sanitize-html";

/**
 * Sanitiza el HTML de contenido de blog antes de renderizarlo.
 * Permite solo etiquetas y atributos producidos por el editor; neutraliza
 * scripts, handlers inline y URIs peligrosas.
 */
export function sanitizeBlogHtml(html: string): string {
  if (!html || !html.trim()) return "";

  return sanitizeHtml(html, {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "br", "hr", "pre", "code", "blockquote", "cite",
      "ul", "ol", "li",
      "strong", "em", "b", "i", "u", "s", "mark", "small", "sub", "sup", "span",
      "a", "img",
      "figure", "figcaption",
      "table", "thead", "tbody", "tr", "th", "td",
      "div", "section", "article", "aside",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
      h2: ["id"],
      h3: ["id"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    disallowedTagsMode: "discard",
  });
}
