
import "server-only";

import { Resend } from "resend";

export const emailService = {
  async sendPasswordResetEmail(
    email: string,
    fullName: string,
    resetUrl: string
  ) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    if (!apiKey || !from) {
      throw new Error("Email delivery is not configured.");
    }

    const resend = new Resend(apiKey);

    const { error } = await resend.emails.send({
      from,
      to: email,
      subject: "Reset your UOKSDA portal password",
      text: [
        `Hello ${fullName},`,
        "",
        "A password reset was requested for your UOKSDA leadership portal account.",
        "",
        "Use the link below to reset your password:",
        resetUrl,
        "",
        "This link expires in 30 minutes and can only be used once.",
        "",
        "If you did not request this, you can safely ignore this email.",
        "",
        "UOKSDA Church",
      ].join("\n"),
    });

    if (error) {
      throw new Error("Password reset email could not be sent.");
    }
  },
};
