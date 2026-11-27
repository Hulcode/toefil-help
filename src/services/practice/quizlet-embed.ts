export function parseQuizletEmbedInput(input: string): string {
  const trimmedInput = input.trim();
  const iframeSource = /<iframe\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>/i.exec(trimmedInput);
  const source = (iframeSource?.[1] ?? iframeSource?.[2] ?? trimmedInput).replace(/&amp;/gi, "&");

  let url: URL;
  try {
    url = new URL(source);
  } catch {
    throw new Error("Paste a Quizlet embed URL or its iframe code.");
  }

  if (url.protocol !== "https:" || !["quizlet.com", "www.quizlet.com"].includes(url.hostname.toLowerCase())) {
    throw new Error("Quiz embeds must use an HTTPS Quizlet URL.");
  }

  const pathSegments = url.pathname.split("/").filter(Boolean);
  if (!/^\d+$/.test(pathSegments[0] ?? "") || pathSegments[pathSegments.length - 1] !== "embed") {
    throw new Error("Use the Quizlet embed URL that ends with /embed.");
  }

  return url.toString();
}

export function isQuizletFlashcardsEmbed(embedUrl: string) {
  try {
    const pathSegments = new URL(embedUrl).pathname.split("/").filter(Boolean);
    return pathSegments.length === 3 &&
      /^\d+$/.test(pathSegments[0] ?? "") &&
      pathSegments[1]?.toLowerCase() === "flashcards" &&
      pathSegments[2]?.toLowerCase() === "embed";
  } catch {
    return false;
  }
}
