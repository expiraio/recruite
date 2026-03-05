import React from "react";
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";
import { getTemplateTheme } from "@/lib/cv-theme";
import { CvPdfDocument } from "@/lib/cv-pdf-document";
import type { CvSectionsForPdf, CvPdfTheme } from "@/lib/cv-pdf-document";

/** GET /api/candidates/cvs/[id]/pdf — Generate and download CV as PDF. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const cv = await prisma.cvDocument.findFirst({
      where: { id, candidateId: profile.id },
      include: { template: true },
    });
    if (!cv) {
      return NextResponse.json({ error: "CV introuvable." }, { status: 404 });
    }

    const sectionsRaw = cv.sections as unknown as CvSectionsForPdf;
    const profilePhotoUrl = profile.profilePhotoUrl ?? sectionsRaw.identity.profilePhotoUrl ?? null;
    const baseUrl =
      typeof request.url === "string"
        ? new URL(request.url).origin
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000";
    const absolutePhotoUrl =
      profilePhotoUrl && profilePhotoUrl.startsWith("/") ? `${baseUrl}${profilePhotoUrl}` : profilePhotoUrl;

    const sections: CvSectionsForPdf = {
      ...sectionsRaw,
      identity: {
        ...sectionsRaw.identity,
        profilePhotoUrl: absolutePhotoUrl ?? null,
      },
    };

    const templateSlug = cv.template?.slug ?? undefined;
    const layout = (cv.template?.layout === "two_columns" ? "two_columns" : "single_column") as "single_column" | "two_columns";
    const themeFromSlug = getTemplateTheme(templateSlug);
    const accent = themeFromSlug.accent && !themeFromSlug.accent.startsWith("var(") ? themeFromSlug.accent : "#333333";
    const theme: CvPdfTheme = {
      accent,
      sidebarBg: themeFromSlug.sidebarBg && !themeFromSlug.sidebarBg.startsWith("var(") ? themeFromSlug.sidebarBg : undefined,
      sidebarLight: themeFromSlug.sidebarLight,
      paper: themeFromSlug.paper && !themeFromSlug.paper.startsWith("var(") ? themeFromSlug.paper : undefined,
      rule: themeFromSlug.rule && !themeFromSlug.rule.startsWith("var(") ? themeFromSlug.rule : undefined,
    };

    const safeFileName = String(cv.name)
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .trim() || "mon-cv";
    const filename = `CV_${safeFileName}.pdf`;

    const element = React.createElement(CvPdfDocument, {
      name: cv.name,
      sections,
      accentColor: accent,
      layout,
      theme,
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const buffer = await renderToBuffer(element as React.ReactElement<any>);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(buffer.length),
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("PDF export error:", e);
    return NextResponse.json(
      { error: "Erreur lors de la génération du PDF." },
      { status: 500 }
    );
  }
}
