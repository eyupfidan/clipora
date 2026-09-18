/**
 * Normalizes a text string for flexible Turkish and case-insensitive search.
 * Folds Turkish characters (ç, ğ, ı, ö, ş, ü, İ, I) to their base ASCII equivalents,
 * converts to lowercase, and strips diacritics.
 */
export function normalizeTurkish(text: string): string {
  if (!text) return "";
  return text
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .replace(/ı/g, "i")
    .toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Checks whether the source text contains the search query,
 * handling Turkish characters (ç/c, ğ/g, ı/i, ö/o, ş/s, ü/u) and case insensitivity.
 */
export function matchesSearch(
  source: string | null | undefined,
  query: string
): boolean {
  if (!source || !query) return false;
  const normSource = normalizeTurkish(source);
  const normQuery = normalizeTurkish(query);
  return normSource.includes(normQuery);
}

/**
 * Generates an array of search variations for database queries (Prisma/SQL),
 * ensuring PostgreSQL ILIKE matches Turkish uppercase/lowercase dotted letters
 * as well as interchangeable Turkish/Latin characters (e.g. u <-> ü, o <-> ö).
 */
export function getSearchVariations(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const variations = new Set<string>();
  variations.add(trimmed);
  variations.add(trimmed.toLocaleLowerCase("tr-TR"));
  variations.add(trimmed.toLocaleUpperCase("tr-TR"));
  variations.add(trimmed.toLowerCase());
  variations.add(trimmed.toUpperCase());

  // ASCII/Latin folded version (e.g., bilişim -> bilisim)
  const ascii = trimmed
    .replace(/İ/g, "I")
    .replace(/ı/g, "i")
    .toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u");

  variations.add(ascii);
  variations.add(ascii.toUpperCase());
  variations.add(ascii.toLowerCase());

  // Turkish dotted uppercase (e.g., BİLİŞİM)
  variations.add(ascii.replace(/i/g, "İ").toLocaleUpperCase("tr-TR"));

  const chars = Array.from(trimmed.toLocaleLowerCase("tr-TR"));
  if (chars.length <= 40) {
    // Turkish accented equivalent (e.g. mudur -> müdür, bilisim -> bilişim / bılışım)
    const allTurkish = chars
      .map((ch) => {
        if (ch === "c") return "ç";
        if (ch === "g") return "ğ";
        if (ch === "i") return "ı";
        if (ch === "o") return "ö";
        if (ch === "s") return "ş";
        if (ch === "u") return "ü";
        return ch;
      })
      .join("");
    variations.add(allTurkish);
    variations.add(allTurkish.toLocaleUpperCase("tr-TR"));

    // Dotted-i Turkish equivalent
    const allDottedI = chars
      .map((ch) => {
        if (ch === "c") return "ç";
        if (ch === "g") return "ğ";
        if (ch === "i") return "i";
        if (ch === "o") return "ö";
        if (ch === "s") return "ş";
        if (ch === "u") return "ü";
        return ch;
      })
      .join("");
    variations.add(allDottedI);
    variations.add(allDottedI.toLocaleUpperCase("tr-TR"));
  }

  return Array.from(variations).filter(Boolean);
}

const TURKISH_REGEX_CHAR_MAP: Record<string, string> = {
  c: "[cçCÇ]",
  ç: "[cçCÇ]",
  g: "[gğGĞ]",
  ğ: "[gğGĞ]",
  i: "[iıİI]",
  ı: "[iıİI]",
  o: "[oöOÖ]",
  ö: "[oöOÖ]",
  s: "[sşSŞ]",
  ş: "[sşSŞ]",
  u: "[uüUÜ]",
  ü: "[uüUÜ]"
};

/**
 * Builds a RegExp that matches both exact and Turkish-interchangeable character forms
 * (e.g., 'güre' matches 'Gure', 'Güre', 'gure', 'GÜRE').
 */
export function buildFlexibleSearchRegex(query: string): RegExp | null {
  const trimmed = query.trim();
  if (!trimmed) return null;

  try {
    const pattern = Array.from(trimmed)
      .map((ch) => {
        const lower = ch.toLocaleLowerCase("tr-TR");
        if (TURKISH_REGEX_CHAR_MAP[lower]) {
          return TURKISH_REGEX_CHAR_MAP[lower];
        }
        return ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("");

    return new RegExp(pattern, "giu");
  } catch {
    return null;
  }
}
