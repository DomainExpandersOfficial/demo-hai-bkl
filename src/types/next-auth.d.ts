import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/lib/auth";

declare module "next-auth" {
  interface User {
    role?: UserRole | null;
    otpVerified?: boolean;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole | null;
      otpVerified: boolean;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: UserRole | null;
    otpVerified?: boolean;
  }
}
