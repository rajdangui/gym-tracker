import { NextRequest, NextResponse } from "next/server";
import {
  checkScopedRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/agent-security";

export async function GET(request: NextRequest) {
  const rate = checkScopedRateLimit("youtube-guide", getClientIp(request), 25, 60_000);
  if (!rate.allowed) {
    return rateLimitResponse(rate.retryAfterSec, "form guide video lookups");
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";

  if (!q) {
    return NextResponse.json({ videoId: null, searchUrl: "https://www.youtube.com" });
  }

  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    q
  )}`;

  try {
    // Optional: official YouTube Data API v3 if key is configured
    const ytKey = process.env.YOUTUBE_API_KEY;
    if (ytKey) {
      const apiRes = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=1&q=${encodeURIComponent(
          q
        )}&key=${encodeURIComponent(ytKey)}`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (apiRes.status === 429) {
        return rateLimitResponse(15, "YouTube video guide requests");
      }
      if (apiRes.ok) {
        const data = await apiRes.json();
        const item = data?.items?.[0];
        const videoId = item?.id?.videoId;
        if (typeof videoId === "string" && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
          return NextResponse.json({
            videoId,
            title: item?.snippet?.title ?? q,
            searchUrl,
          });
        }
      }
    }

    // Fallback: fetch public YouTube search results page and extract top videoId
    const res = await fetch(searchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(4500),
    });

    if (res.status === 429) {
      return rateLimitResponse(15, "YouTube video guide requests");
    }
    if (res.ok) {
      const html = await res.text();
      const match = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
      if (match?.[1]) {
        return NextResponse.json({
          videoId: match[1],
          title: q,
          searchUrl,
        });
      }
    }
  } catch {
    // Gracefully fall back to direct YouTube search link
  }

  return NextResponse.json({
    videoId: null,
    title: q,
    searchUrl,
  });
}
