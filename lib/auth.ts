import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db, home } from "./db";
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    requireEmailVerification: process.env.NODE_ENV === "production",
  },
  emailVerification: {
    sendOnSignUp: process.env.NODE_ENV === "production",
    sendVerificationEmail: async ({ user, url }) => {
      if (!process.env.EMAIL_API_KEY || !process.env.EMAIL_FROM)
        throw Error("Email unavailable");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.EMAIL_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: user.email,
          subject: "Verify your EverMoment email",
          text: "Confirm your address at " + url,
        }),
      });
      if (!response.ok) throw Error("Delivery failed");
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await home(user.id);
        },
      },
    },
  },
  rateLimit: { enabled: true, max: 60, window: 60 },
});
