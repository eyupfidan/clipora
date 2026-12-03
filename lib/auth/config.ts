import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { transferLegacyDataToUser } from "@/lib/auth/legacy-data";
import { consumeAuthAttempt, getClientIp } from "@/lib/auth/rate-limit";
import { isRegistrationAllowed } from "@/lib/auth/registration";
import {
  createWebSession,
  deleteWebSession,
  isWebSessionActive,
  WEB_SESSION_MAX_AGE_SECONDS,
  WEB_SESSION_REVOKED
} from "@/lib/auth/web-session";
import { prisma } from "@/lib/database/prisma";
import { initializeDefaultLabels } from "@/lib/notes/default-labels";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: WEB_SESSION_MAX_AGE_SECONDS
  },
  logger: {
    error(code, metadata) {
      const error = metadata instanceof Error ? metadata : metadata?.error;
      if (code === "JWT_SESSION_ERROR" && error?.message === WEB_SESSION_REVOKED) return;
      console.error(`[next-auth][error][${code}]`, metadata);
    }
  },
  pages: {
    signIn: "/auth/login"
  },
  providers: [
    ...(googleClientId && googleClientSecret
      ? [
          GoogleProvider({
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            allowDangerousEmailAccountLinking: true
          })
        ]
      : []),
    CredentialsProvider({
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials, req) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password ?? "";

        if (!email || !password) {
          return null;
        }

        if (!consumeAuthAttempt("login", getClientIp(req?.headers), email).allowed) {
          throw new Error("TooManyAttempts");
        }

        const user = await prisma.user.findUnique({
          where: { email }
        });

        if (!user?.passwordHash) {
          return null;
        }

        const isValidPassword = await bcrypt.compare(password, user.passwordHash);

        if (!isValidPassword) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image
        };
      }
    })
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        const existingAccount = await prisma.account.findUnique({
          where: {
            provider_providerAccountId: {
              provider: account.provider,
              providerAccountId: account.providerAccountId
            }
          },
          select: { userId: true }
        });
        if (existingAccount) return true;

        const normalizedEmail = user.email?.trim().toLowerCase();
        if (normalizedEmail) {
          const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true }
          });
          if (existingUser) return true;
        }

        if (!(await isRegistrationAllowed())) {
          return "/auth/login?error=RegistrationDisabled";
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.sid = await createWebSession(user.id);
        return token;
      }

      if (!token.id || !token.sid || !(await isWebSessionActive(token.sid, token.id))) {
        throw new Error(WEB_SESSION_REVOKED);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = String(token.id);
      }
      session.sessionId = token.sid;
      return session;
    }
  },
  events: {
    async signOut({ token }) {
      if (token?.sid) await deleteWebSession(token.sid);
    },
    async createUser({ user }) {
      if (user.id) {
        await transferLegacyDataToUser(user.id);
        await initializeDefaultLabels(user.id);
      }
    }
  }
};

export function isGoogleAuthConfigured() {
  return Boolean(googleClientId && googleClientSecret);
}
