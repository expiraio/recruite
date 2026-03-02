import type { TemplateType } from "./email-templates";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { renderCandidateEmail, getStageLabel } from "./email-templates";
import { sendSms } from "./sms";
import { sendWhatsApp } from "./whatsapp";

export type AutomationConfig = {
  templateKey?: string;
  subject?: string;
  body?: string;
  daysThreshold?: number;
  webhookUrl?: string;
};

type RunAutomationsParams = {
  jobOfferId: string;
  newStage: string;
  offer: { title: string; companyName?: string | null };
  candidate: { firstName: string | null; lastName: string | null; email: string | null; phone?: string | null };
};

/**
 * Run pipeline automations for "stage_entered" (emails and/or Slack).
 * If there are automations for this stage, only those are run; otherwise the default stage_change/rejection email is sent.
 */
export async function runPipelineAutomationsForStage(params: RunAutomationsParams): Promise<void> {
  const { jobOfferId, newStage, offer, candidate } = params;
  const email = candidate.email;
  const companyPhrase = offer.companyName?.trim() ? ` chez ${offer.companyName.trim()}` : "";
  const firstName = [candidate.firstName, candidate.lastName].filter(Boolean).join(" ").trim() || "Candidat";
  const stageLabel = getStageLabel(newStage);

  const automations = await prisma.pipelineAutomation.findMany({
    where: {
      jobOfferId,
      triggerType: "stage_entered",
      sourceStage: newStage,
    },
    orderBy: { displayOrder: "asc" },
  });

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  const applicationsUrl = baseUrl ? `${baseUrl}/dashboard/applications` : "/dashboard/applications";

  if (automations.length > 0) {
    for (const auto of automations) {
      const config = (auto.config as AutomationConfig) || {};
      if (auto.action === "notify_slack") {
        const webhookUrl = config.webhookUrl?.trim();
        if (webhookUrl) {
          const text =
            newStage === "rejected"
              ? `Candidat *${firstName}* refusé pour le poste « ${offer.title} »${companyPhrase}.`
              : `Candidat *${firstName}* est passé en étape *${stageLabel}* pour le poste « ${offer.title} »${companyPhrase}.`;
          await sendSlackNotification(webhookUrl, text).catch(() => {});
        }
        continue;
      }
      if (auto.action === "send_sms") {
        const phone = candidate.phone?.trim();
        if (phone) {
          const vars: Record<string, string> = {
            firstName,
            jobTitle: offer.title,
            companyName: companyPhrase,
            stage: newStage,
            stageLabel,
            applicationsUrl,
          };
          const message = config.body?.trim()
            ? replaceVars(config.body, vars)
            : newStage === "rejected"
              ? `${firstName}, nous vous informons que votre candidature pour le poste « ${offer.title} »${companyPhrase} n'a pas été retenue.`
              : `${firstName}, vous êtes passé en étape « ${stageLabel} » pour le poste « ${offer.title} »${companyPhrase}.`;
          const result = await sendSms(phone, message);
          if (!result.ok && process.env.NODE_ENV === "development") {
            console.warn("[SMS]", result.error);
          }
        }
        continue;
      }
      if (auto.action === "send_whatsapp") {
        const phone = candidate.phone?.trim();
        if (phone) {
          const vars: Record<string, string> = {
            firstName,
            jobTitle: offer.title,
            companyName: companyPhrase,
            stage: newStage,
            stageLabel,
            applicationsUrl,
          };
          const message = config.body?.trim()
            ? replaceVars(config.body, vars)
            : newStage === "rejected"
              ? `${firstName}, nous vous informons que votre candidature pour le poste « ${offer.title} »${companyPhrase} n'a pas été retenue.`
              : `${firstName}, vous êtes passé en étape « ${stageLabel} » pour le poste « ${offer.title} »${companyPhrase}.`;
          const result = await sendWhatsApp(phone, message);
          if (!result.ok && process.env.NODE_ENV === "development") {
            console.warn("[WhatsApp]", result.error);
          }
        }
        continue;
      }
      // send_email
      if (!email) continue;
      let subject: string;
      let html: string;
      let text: string;

      if (config.templateKey && ["stage_change", "application_received", "rejection"].includes(config.templateKey)) {
        const templateType = config.templateKey as TemplateType;
        const vars: Parameters<typeof renderCandidateEmail>[1] = {
          firstName,
          jobTitle: offer.title,
          companyName: companyPhrase,
          stage: newStage,
          stageLabel,
          applicationsUrl: templateType === "rejection" ? applicationsUrl : undefined,
        };
        const rendered = renderCandidateEmail(templateType, vars);
        subject = rendered.subject;
        html = rendered.html;
        text = rendered.text;
      } else if (config.subject != null && config.body != null) {
        const vars: Record<string, string> = {
          firstName,
          jobTitle: offer.title,
          companyName: companyPhrase,
          stage: newStage,
          stageLabel,
          applicationsUrl,
        };
        subject = replaceVars(config.subject, vars);
        text = replaceVars(config.body, vars);
        html = text.replace(/\n/g, "<br>\n");
      } else {
        const rendered = renderCandidateEmail("stage_change", {
          firstName,
          jobTitle: offer.title,
          companyName: companyPhrase,
          stage: newStage,
          stageLabel,
        });
        subject = rendered.subject;
        html = rendered.html;
        text = rendered.text;
      }

      await sendEmail({ to: email, subject, html, text });
    }
    return;
  }

  // No automations: send default email (candidate only)
  if (!email) return;
  if (newStage === "rejected") {
    const { subject, html, text } = renderCandidateEmail("rejection", {
      firstName,
      jobTitle: offer.title,
      companyName: companyPhrase,
      applicationsUrl,
    });
    await sendEmail({ to: email, subject, html, text });
  } else {
    const { subject, html, text } = renderCandidateEmail("stage_change", {
      firstName,
      jobTitle: offer.title,
      companyName: companyPhrase,
      stage: newStage,
      stageLabel: getStageLabel(newStage),
    });
    await sendEmail({ to: email, subject, html, text });
  }
}

/**
 * POST a simple message to a Slack Incoming Webhook URL.
 * Payload: { text: string } (Slack markdown-like formatting supported in text).
 */
export async function sendSlackNotification(webhookUrl: string, text: string): Promise<void> {
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    throw new Error(`Slack webhook failed: ${res.status}`);
  }
}

function replaceVars(text: string, vars: Record<string, string>): string {
  let out = text;
  for (const [key, value] of Object.entries(vars)) {
    out = out.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value ?? "");
  }
  return out;
}
