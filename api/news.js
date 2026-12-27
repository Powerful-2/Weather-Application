export default async function handler(req, res) {
  const { city, country } = req.query;

  if (!city) {
    return res.status(400).json({ error: "City parameter is required" });
  }

  const apiKey = process.env.GNEWS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server missing GNEWS_API_KEY" });
  }

  const searchQuery = country ? `${city} ${country}` : city;
  const gnewsUrl = [
    "https://",
    "gnews.io",
    "/api/v4/search?q=",
    encodeURIComponent(searchQuery),
    "&lang=en&max=4&apikey=",
    apiKey,
  ].join("");

  try {
    const response = await fetch(gnewsUrl);
    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: `GNews API error: ${response.status}` });
    }

    const data = await response.json();
    return res.status(200).json({ articles: data.articles || [] });
  } catch (error) {
    console.error("Serverless news fetch failed:", error);
    return res.status(500).json({ error: "Failed to fetch city news" });
  }
}
