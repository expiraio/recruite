import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import LinkedIn from "next-auth/providers/linkedin";
import speakeasy from "speakeasy";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent } from "@/lib/security-audit";

const linkedInEnabled =
  typeof process.env.LINKEDIN_CLIENT_ID === "string" &&
  process.env.LINKEDIN_CLIENT_ID.length > 0 &&
  typeof process.env.LINKEDIN_CLIENT_SECRET === "string" &&
  process.env.LINKEDIN_CLIENT_SECRET.length > 0;

const githubEnabled =
  typeof process.env.GITHUB_CLIENT_ID === "string" &&
  process.env.GITHUB_CLIENT_ID.length > 0 &&
  typeof process.env.GITHUB_CLIENT_SECRET === "string" &&
  process.env.GITHUB_CLIENT_SECRET.length > 0;

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    ...(linkedInEnabled
      ? [
          LinkedIn({
            clientId: process.env.LINKEDIN_CLIENT_ID!,
            clientSecret: process.env.LINKEDIN_CLIENT_SECRET!,
            authorization: { params: { scope: "openid profile email" } },
          }),
        ]
      : []),
    ...(githubEnabled
      ? [
          GitHub({
            clientId: process.env.GITHUB_CLIENT_ID!,
            clientSecret: process.env.GITHUB_CLIENT_SECRET!,
            authorization: { params: { scope: "read:user user:email" } },
          }),
        ]
      : []),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        totp: { label: "Code 2FA", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = String(credentials.email).toLowerCase();
        const password = String(credentials.password);
        const totpCode = typeof credentials.totp === "string" ? credentials.totp.replace(/\s/g, "") : "";

        const WINDOW_MS = 15 * 60 * 1000; // 15 min
        const MAX_ATTEMPTS = 5;
        const now = new Date();

        const attempt = await prisma.loginAttempt.findUnique({
          where: { email },
        });
        if (attempt) {
          const elapsed = now.getTime() - attempt.windowStartAt.getTime();
          if (elapsed < WINDOW_MS && attempt.attemptCount >= MAX_ATTEMPTS) {
            logSecurityEvent({ action: "login_locked", details: { email } }).catch(() => {});
            return null; // locked
          }
        }

        const user = await prisma.user.findFirst({
          where: { email, deletedAt: null },
          select: { id: true, email: true, passwordHash: true, role: true, totpSecret: true },
        });
        if (!user?.passwordHash) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
          logSecurityEvent({ action: "login_failure", details: { email } }).catch(() => {});
          if (attempt) {
            const elapsed = now.getTime() - attempt.windowStartAt.getTime();
            if (elapsed >= WINDOW_MS) {
              await prisma.loginAttempt.update({
                where: { email },
                data: { attemptCount: 1, windowStartAt: now },
              });
            } else {
              await prisma.loginAttempt.update({
                where: { email },
                data: { attemptCount: { increment: 1 } },
              });
            }
          } else {
            await prisma.loginAttempt.create({
              data: { email, attemptCount: 1, windowStartAt: now },
            });
          }
          return null;
        }

        if (user.totpSecret) {
          if (!totpCode || totpCode.length !== 6) return null;
          const valid = speakeasy.totp.verify({
            secret: user.totpSecret,
            encoding: "base32",
            token: totpCode,
            window: 1,
          });
          if (!valid) return null;
        }

        await prisma.loginAttempt.deleteMany({ where: { email } }).catch(() => {});
        logSecurityEvent({ userId: user.id, action: "login_success" }).catch(() => {});
        return {
          id: user.id,
          email: user.email,
          name: [user.email].join(" "),
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (user && (user as { id?: string }).id) {
        token.id = (user as { id: string }).id;
        token.role = (user as { role?: string }).role;
        if (token.role === "agency") {
          const au = await prisma.agencyUser.findUnique({
            where: { userId: token.id as string },
            select: { agencyId: true },
          });
          token.agencyId = au?.agencyId ?? null;
        }
        return token;
      }
      if (account && profile && (profile as { email?: string }).email) {
        const email = String((profile as { email?: string }).email).toLowerCase();
        let dbUser = await prisma.user.findFirst({
          where: { email, deletedAt: null },
        });
        if (!dbUser) {
          const name = (profile as { name?: string }).name ?? email;
          const parts = name.split(" ").filter(Boolean);
          const firstName = parts[0] ?? "User";
          const lastName = parts.slice(1).join(" ") || "";
          dbUser = await prisma.user.create({
            data: {
              email,
              role: "candidate",
              emailVerified: true,
            },
          });
          await prisma.candidateProfile.create({
            data: { userId: dbUser.id, firstName, lastName },
          });
        }
        token.id = dbUser.id;
        token.role = dbUser.role;

        if (account.provider === "linkedin" && account.access_token) {
          const sub = (profile as { sub?: string }).sub ?? "";
          const expiresAt = account.expires_at
            ? new Date(account.expires_at * 1000)
            : null;
          await prisma.linkedInAccount.upsert({
            where: { userId: dbUser.id },
            create: {
              userId: dbUser.id,
              accessToken: account.access_token,
              refreshToken: account.refresh_token ?? null,
              expiresAt,
              linkedInId: sub,
            },
            update: {
              accessToken: account.access_token,
              refreshToken: account.refresh_token ?? null,
              expiresAt,
              linkedInId: sub,
            },
          }).catch((err) => console.error("LinkedIn account save error:", err));
        }
        if (account.provider === "github" && account.access_token) {
          const ghProfile = profile as { id?: number; login?: string };
          const githubId = String(ghProfile.id ?? "");
          const login = ghProfile.login ?? "";
          const expiresAt = account.expires_at
            ? new Date(account.expires_at * 1000)
            : null;
          if (githubId && login) {
            await prisma.gitHubAccount.upsert({
              where: { userId: dbUser.id },
              create: {
                userId: dbUser.id,
                accessToken: account.access_token,
                refreshToken: account.refresh_token ?? null,
                expiresAt,
                githubId,
                login,
              },
              update: {
                accessToken: account.access_token,
                refreshToken: account.refresh_token ?? null,
                expiresAt,
                githubId,
                login,
              },
            }).catch((err) => console.error("GitHub account save error:", err));
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
        if (token.role === "agency" && token.agencyId) {
          (session.user as { agencyId?: string }).agencyId = token.agencyId as string;
        }
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  secret: process.env.NEXTAUTH_SECRET,
});
