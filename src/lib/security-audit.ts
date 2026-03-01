import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type AuditAction =
  | "login_success"
  | "login_failure"
  | "login_locked"
  | "logout"
  | "password_reset_request"
  | "password_reset_confirm"
  | "email_verified"
  | "account_delete_request"
  | "account_reactivation_request"
  | "account_reactivation_confirm"
  | "register_candidate"
  | "register_recruiter"
  | "gdpr_consent"
  | "gdpr_consent_withdraw";

export async function logSecurityEvent(params: {
  userId?: string | null;
  action: AuditAction;
  details?: Record<string, unknown>;
  ip?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  try {
    await prisma.securityAuditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        details: (params.details ?? undefined) as Prisma.InputJsonValue | undefined,
        ip: params.ip ?? null,
        userAgent: params.userAgent ?? null,
      },
    });
  } catch (err) {
    console.error("Security audit log failed:", err);
  }
}

export function getClientInfo(request: Request | null): { ip?: string; userAgent?: string } {
  if (!request) return {};
  const headers = request.headers;
  const forwarded = headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0]?.trim() : headers.get("x-real-ip") ?? undefined;
  const userAgent = headers.get("user-agent") ?? undefined;
  return { ip, userAgent };
}
