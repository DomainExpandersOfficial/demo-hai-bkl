import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verifyAuthBridgeToken } from "@/lib/otp";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 30,
  },
  pages: {
    signIn: "/auth",
  },
  providers: [
    Credentials({
      id: "email-otp",
      name: "Email OTP",
      credentials: {
        bridgeToken: { label: "Verification Token", type: "text" },
      },
      async authorize(credentials) {
        const token = typeof credentials?.bridgeToken === "string" ? credentials.bridgeToken : "";
        const payload = verifyAuthBridgeToken(token);
        if (!payload) return null;

        return {
          id: payload.id,
          email: payload.email,
          name: payload.name,
          role: payload.role,
          otpVerified: true,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? null;
        token.otpVerified = true;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = String(token.id);
        session.user.role = token.role ?? null;
        session.user.otpVerified = Boolean(token.otpVerified);
      }
      return session;
    },
  },
});
