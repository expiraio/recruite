import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { registerStream, unregisterStream } from "@/lib/notification-bus";

/**
 * GET /api/notifications/stream
 * Server-Sent Events: real-time notifications for the authenticated user.
 * Client: new EventSource('/api/notifications/stream', { withCredentials: true }) with cookies.
 * Events: e.g. "profile_view" when a recruiter views the candidate's profile.
 */
export async function GET() {
  const session = await auth();
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let controllerRef: ReadableStreamDefaultController<Uint8Array> | null = null;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controllerRef = controller;
      registerStream(userId, controller);
      const welcome = new TextEncoder().encode(
        `event: connected\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`
      );
      controller.enqueue(welcome);
    },
    cancel() {
      if (controllerRef) unregisterStream(userId, controllerRef);
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Connection: "keep-alive",
    },
  });
}
