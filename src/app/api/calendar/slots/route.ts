import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-utils";
import { getAvailability, suggestSlots } from "@/lib/calendar-service";

export async function GET(request: NextRequest) {
  try {
    const session = await requireUser();
    const userId = (session.user as { id?: string }).id;
    const email = session.user?.email;
    if (!userId || !email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const duration = Math.min(120, Math.max(15, parseInt(searchParams.get("duration") ?? "30", 10) || 30));
    const step = Math.min(60, Math.max(15, parseInt(searchParams.get("step") ?? "30", 10) || 30));
    const provider = searchParams.get("provider") === "outlook" ? "outlook" : undefined;
    if (!fromParam || !toParam) {
      return NextResponse.json(
        { error: "missing_params", message: "Paramètres from et to (ISO date) requis." },
        { status: 400 }
      );
    }
    const from = new Date(fromParam);
    const to = new Date(toParam);
    if (isNaN(from.getTime()) || isNaN(to.getTime()) || from >= to) {
      return NextResponse.json(
        { error: "invalid_range", message: "Plage de dates invalide." },
        { status: 400 }
      );
    }
    const busy = await getAvailability(userId, email, from, to, provider);
    const slots = suggestSlots(busy, from, to, duration, step);
    return NextResponse.json({ slots });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
