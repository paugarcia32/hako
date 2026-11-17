import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractArticle } from "./extract-article.js";

const fixture = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

describe("extractArticle", () => {
  it("extracts a blog post's metadata and its body as markdown without the page chrome", async () => {
    const article = await extractArticle(
      fixture("blog-post.html"),
      "https://notes.example.com/posts/wal",
    );

    expect(article).toMatchObject({
      title: "Understanding SQLite WAL mode",
      description: "How write-ahead logging works in SQLite and when to turn it on.",
      siteName: "Field Notes",
      faviconUrl: "https://notes.example.com/favicon-32.png",
      imageUrl: "https://notes.example.com/images/wal-cover.png",
      lang: "en",
    });
    expect(article.wordCount).toBeGreaterThan(250);
    expect(article.contentMd).toContain("## Turning it on");
    expect(article.contentMd).toContain("```sql\nPRAGMA journal_mode = WAL;");
    expect(article.contentMd).toContain("- WAL does not work over network file systems");
    expect(article.contentMd).toContain("(https://notes.example.com/images/wal-diagram.png)");
    for (const chrome of [
      "Subscribe to the newsletter",
      "Popular posts",
      "Share on Twitter",
      "All rights reserved",
    ]) {
      expect(article.contentMd).not.toContain(chrome);
    }
  });

  it("uses JSON-LD and Open Graph data from a news page and drops ads and banners", async () => {
    const article = await extractArticle(
      fixture("news-article.html"),
      "https://diariodelpuerto.example/local/carriles-bici",
    );

    expect(article).toMatchObject({
      title: "El ayuntamiento amplía la red de carriles bici",
      siteName: "Diario del Puerto",
      faviconUrl: "https://cdn.diariodelpuerto.example/favicon.ico",
      imageUrl: "https://cdn.diariodelpuerto.example/fotos/carril-bici.jpg",
      lang: "es-ES",
    });
    expect(article.contentMd).toContain("## Obras por fases");
    expect(article.contentMd).toContain("> «Queremos que ir en bici");
    for (const chrome of ["Usamos cookies", "Publicidad", "Te puede interesar"]) {
      expect(article.contentMd).not.toContain(chrome);
    }
  });

  it("returns little content for a landing page and ignores a data: favicon", async () => {
    const article = await extractArticle(fixture("landing-page.html"), "https://plotline.example/");

    expect(article.title).toBe("Plotline — Plan your week in minutes");
    expect(article.description).toBe("A calm weekly planner for small teams.");
    expect(article.wordCount).toBeLessThan(50);
    expect(article.faviconUrl).toBeUndefined();
  });

  it("fails with extract_empty, not retryable, when there is nothing to extract", async () => {
    await expect(
      extractArticle("<html><head></head><body></body></html>", "https://empty.example/"),
    ).rejects.toMatchObject({ code: "extract_empty", retryable: false });
  });
});
