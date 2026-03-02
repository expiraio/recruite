import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyUnsubscribeToken } from "@/lib/outreach-unsubscribe";

/**
 * GET /api/public/outreach-unsubscribe?token=...
 * One-click unsubscribe for outreach sequence emails. No auth.
 * Verifies signed token, sets recipient status to unsubscribed, returns HTML confirmation.
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token?.trim()) {
    return new NextResponse(
      `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Lien invalide</title></head><body style="font-family:sans-serif;max-width:480px;margin:2rem auto;padding:1rem;"><h1>Lien invalide</h1><p>Ce lien de désinscription est invalide ou a déjà été utilisé.</p></body></html>`,
      { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  const recipientId = verifyUnsubscribeToken(token);
  if (!recipientId) {
    return new NextResponse(
      `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Lien invalide</title></head><body style="font-family:sans-serif;max-width:480px;margin:2rem auto;padding:1rem;"><h1>Lien invalide</h1><p>Ce lien de désinscription est invalide ou a expiré.</p></body></html>`,
      { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  const recipient = await prisma.outreachRecipient.findUnique({
    where: { id: recipientId },
    select: { id: true, status: true },
  });
  if (!recipient) {
    return new NextResponse(
      `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Lien invalide</title></head><body style="font-family:sans-serif;max-width:480px;margin:2rem auto;padding:1rem;"><h1>Lien invalide</h1><p>Ce lien de désinscription n'est plus valide.</p></body></html>`,
      { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  if (recipient.status !== "unsubscribed") {
    await prisma.$transaction([
      prisma.outreachRecipient.update({
        where: { id: recipientId },
        data: { status: "unsubscribed", nextStepAt: null },
      }),
      prisma.outreachEvent.create({
        data: {
          recipientId,
          stepIndex: -1,
          type: "unsubscribed",
        },
      }),
    ]);
  }

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Désinscription</title>
</head>
<body style="font-family: system-ui, sans-serif; max-width: 480px; margin: 2rem auto; padding: 1.5rem; line-height: 1.6;">
  <h1 style="font-size: 1.25rem;">Vous êtes désinscrit</h1>
  <p>Vous ne recevrez plus d'emails de cette séquence de la part du recruteur.</p>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
