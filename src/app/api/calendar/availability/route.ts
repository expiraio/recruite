import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-utils";
import { getAvailability } from "@/lib/calendar-service";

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
    const provider = searchParams.get("provider") === "outlook" ? "outlook" : undefined; // google by default or first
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
    return NextResponse.json({ busy });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
