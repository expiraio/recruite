import { NextResponse } from "next/server";
import { geocode } from "@/lib/geocoding";

/**
 * GET /api/geo/geocode?q=Paris
 * Geocode a place name using Nominatim (OpenStreetMap). Use when user sets location + radius for search.
 * One request per second (Nominatim policy). Do not use for live autocomplete.
 */
export async function GET(request: Request) {
  try {
    const url = request.url ? new URL(request.url) : null;
    const q = url?.searchParams.get("q")?.trim() ?? "";
    if (!q) return NextResponse.json({ error: "Missing q" }, { status: 400 });
    const result = await geocode(q);
    if (!result) return NextResponse.json({ error: "Adresse introuvable." }, { status: 404 });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Geocoding failed" }, { status: 500 });
  }
}
