import { describe, expect, it } from "vitest";
import { getSearchVariations, matchesSearch, normalizeTurkish } from "@/lib/utils/search";

describe("normalizeTurkish", () => {
  it("folds Turkish letters and case", () => {
    expect(normalizeTurkish("BİLİŞİM Çağı Öğün Ülkü")).toBe("bilisim cagi ogun ulku");
  });
});

describe("matchesSearch", () => {
  it("matches across Turkish and ASCII spellings", () => {
    expect(matchesSearch("Bilişim Müdürlüğü", "bilisim mudur")).toBe(true);
    expect(matchesSearch("BİLİŞİM", "bilişim")).toBe(true);
    expect(matchesSearch("Notlar", "günlük")).toBe(false);
  });
});

describe("getSearchVariations", () => {
  it("includes dotted uppercase and folded forms for database queries", () => {
    const variations = getSearchVariations("bilişim");
    expect(variations).toEqual(expect.arrayContaining(["bilişim", "BİLİŞİM", "bilisim"]));
  });

  it("returns nothing for blank input", () => {
    expect(getSearchVariations("   ")).toEqual([]);
  });
});
