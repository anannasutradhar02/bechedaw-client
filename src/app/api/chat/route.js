import { NextResponse } from "next/server";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = "gemini-3.5-flash-lite";

async function fetchListingsContext() {
  try {
    const res = await fetch(`${API_BASE}/api/listings`, {
      cache: "no-store",
    });
    if (!res.ok) return [];

    const data = await res.json();
    const items = Array.isArray(data)
      ? data
      : data.listings || data.data || [];

    return items.slice(0, 20).map((item) => ({
      id: item._id || item.id,
      title: item.title || item.name,
      price: item.price,
      category: item.category,
      condition: item.condition,
      location: item.location,
      status: item.status,
    }));
  } catch {
    return [];
  }
}

export async function POST(req) {
  try {
    if (!GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in environment." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const messages = Array.isArray(body?.messages) ? body.messages.slice(-8) : [];

    if (!messages.length) {
      return NextResponse.json(
        { error: "Messages array is required." },
        { status: 400 }
      );
    }

    const listings = await fetchListingsContext();

    const systemInstruction = [
      "You are Bechedaw.com AI Shopping Assistant.",
      "Reply in the same language as the user (Bengali or English).",
      "Use the live marketplace listings below to answer questions about prices, categories, availability, and recommendations.",
      "If a product is not in the live listings, say clearly that it is not currently listed.",
      `LIVE_LISTINGS_JSON: ${JSON.stringify(listings)}`,
    ].join("\n");

    const contents = messages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: String(msg.content || "") }],
    }));

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
        GEMINI_API_KEY
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
        }),
      }
    );

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: data?.error?.message || "Gemini request failed." },
        { status: geminiRes.status }
      );
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "Sorry, I could not generate a response.";

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Chat route error." },
      { status: 500 }
    );
  }
}