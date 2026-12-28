const COUNTRY_CODES = {
  Nigeria: "ng",
  "United Kingdom": "gb",
  "United States": "us",
  France: "fr",
  Germany: "de",
  Canada: "ca",
  India: "in",
  "South Africa": "za",
  Ghana: "gh",
  Kenya: "ke",
};

module.exports = async function handler(req, res) {
  const { city, country } = req.query;

  if (!city) {
    return res.status(400).json({ error: "City parameter is required" });
  }

  const apiKey = process.env.GNEWS_API_KEY;
  const countryCode = country ? COUNTRY_CODES[country] : null;
  const searchQuery = country && !countryCode ? `${city} ${country}` : city;

  const seenTitles = new Set();
  const articles = [];

  // 1. Try GNews first because it includes real article photos
  if (apiKey) {
    try {
      const gnewsUrl = [
        "https://",
        "gnews.io",
        "/api/v4/search?q=",
        encodeURIComponent(searchQuery),
        "&lang=en&sortby=publishedAt&max=8",
        countryCode ? `&country=${countryCode}` : "",
        "&apikey=",
        apiKey,
      ].join("");

      const gnewsRes = await fetch(gnewsUrl);
      if (gnewsRes.ok) {
        const gnewsData = await gnewsRes.json();
        for (const item of gnewsData.articles || []) {
          const key = item.title?.trim().toLowerCase();
          if (!key || seenTitles.has(key)) continue;
          seenTitles.add(key);
          articles.push({
            title: item.title,
            url: item.url,
            publishedAt: item.publishedAt,
            source: { name: item.source?.name || "News" },
            image: item.image || null,
          });
          if (articles.length === 4) break;
        }
      }
    } catch (err) {
      console.warn("GNews fetch skipped, falling back to RSS:", err.message);
    }
  }

  // 2. Fill any remaining slots (up to 4) with fresh Google News RSS stories
  if (articles.length < 4) {
    try {
      const gl = (countryCode || "us").toUpperCase();
      const rssQuery = country ? `${city} ${country}` : city;
      const rssUrl = [
        "https://",
        "news.",
        "google.com",
        "/rss/search?q=",
        encodeURIComponent(`${rssQuery} when:1d`),
        `&hl=en-${gl}&gl=${gl}&ceid=${gl}:en`,
      ].join("");

      const rssRes = await fetch(rssUrl);
      if (rssRes.ok) {
        const xml = await rssRes.text();
        const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];

        for (const match of items) {
          const itemXml = match[1];
          const rawTitle = (itemXml.match(/<title>(.*?)<\/title>/)?.[1] || "")
            .replace(/<!\[CDATA\[|\]\]>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'");

          const link = itemXml.match(/<link>(.*?)<\/link>/)?.[1] || "";
          const pubDate =
            itemXml.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] ||
            new Date().toISOString();
          const source = (
            itemXml.match(/<source[^>]*>(.*?)<\/source>/)?.[1] || "Local News"
          ).replace(/<!\[CDATA\[|\]\]>/g, "");

          const cleanTitle = rawTitle.replace(/\s+-\s+[^-]+$/, "").trim();
          const key = cleanTitle.toLowerCase();
          if (!cleanTitle || seenTitles.has(key)) continue;
          seenTitles.add(key);

          articles.push({
            title: cleanTitle,
            url: link,
            publishedAt: new Date(pubDate).toISOString(),
            source: { name: source },
            image: null,
          });
          if (articles.length === 4) break;
        }
      }
    } catch (err) {
      console.warn("RSS fallback failed:", err.message);
    }
  }

  return res.status(200).json({ articles });
};
