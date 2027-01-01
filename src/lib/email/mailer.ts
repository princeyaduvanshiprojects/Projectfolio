export type EmailProviderName = "resend" | "smtp" | "none";

export interface EmailProviderStatus {
  configured: boolean;
  provider: EmailProviderName;
  fromAddress: string | null;
  error?: string;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export interface SendEmailResult {
  ok: boolean;
  configured: boolean;
  provider: EmailProviderName;
  messageId?: string;
  error?: string;
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("Server email service must not be imported in client code.");
  }
}

export function getEmailProviderStatus(): EmailProviderStatus {
  assertServerOnly();

  const selectedProvider = process.env.EMAIL_PROVIDER?.trim().toLowerCase();
  const resendKey = process.env.RESEND_API_KEY?.trim() || "";
  const emailFrom = process.env.EMAIL_FROM?.trim() || "";

  const smtpHost = process.env.SMTP_HOST?.trim() || "";
  const smtpUser = process.env.SMTP_USER?.trim() || "";
  const smtpPass = process.env.SMTP_PASS?.trim() || "";
  const hasCompleteSmtp = Boolean(smtpHost && smtpUser && smtpPass);

  // Optional SMTP fallback ONLY when explicitly chosen or when Resend key is absent and full SMTP credentials exist.
  const useSmtp =
    selectedProvider === "smtp" ||
    (selectedProvider !== "resend" && !resendKey && hasCompleteSmtp);

  if (useSmtp) {
    if (!hasCompleteSmtp) {
      return {
        configured: false,
        provider: "smtp",
        fromAddress: emailFrom || smtpUser || null,
        error:
          "SMTP email delivery is selected, but SMTP_HOST, SMTP_USER, or SMTP_PASS is missing on the server.",
      };
    }

    return {
      configured: true,
      provider: "smtp",
      fromAddress: emailFrom || process.env.SMTP_FROM?.trim() || smtpUser,
    };
  }

  // Default / Resend API mode: only RESEND_API_KEY and EMAIL_FROM are required.
  // Optional SMTP_* variables are never validated or required here.
  if (!resendKey && !emailFrom) {
    return {
      configured: false,
      provider: "resend",
      fromAddress: null,
      error:
        "Resend email configuration is missing. Set RESEND_API_KEY and EMAIL_FROM on the server.",
    };
  }

  if (!resendKey) {
    return {
      configured: false,
      provider: "resend",
      fromAddress: emailFrom,
      error: "Resend API key is missing. Set RESEND_API_KEY on the server.",
    };
  }

  if (!emailFrom) {
    return {
      configured: false,
      provider: "resend",
      fromAddress: null,
      error: "Resend sender address is missing. Set EMAIL_FROM on the server.",
    };
  }

  return {
    configured: true,
    provider: "resend",
    fromAddress: emailFrom,
  };
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  assertServerOnly();

  const status = getEmailProviderStatus();

  if (!status.configured || !status.fromAddress) {
    return {
      ok: false,
      configured: false,
      provider: status.provider,
      error:
        status.error ||
        "Resend email configuration is incomplete. Set RESEND_API_KEY and EMAIL_FROM on the server.",
    };
  }

  if (status.provider === "resend") {
    const apiKey = process.env.RESEND_API_KEY!.trim();
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: status.fromAddress,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
          ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
        error?: { message?: string } | string;
      };

      if (!response.ok || !payload.id) {
        const msg =
          payload.message ||
          (typeof payload.error === "string"
            ? payload.error
            : payload.error?.message) ||
          `Resend API responded with HTTP ${response.status}`;
        console.error("[email/resend] Delivery failed:", response.status, msg);
        return {
          ok: false,
          configured: true,
          provider: "resend",
          error: msg,
        };
      }

      return {
        ok: true,
        configured: true,
        provider: "resend",
        messageId: payload.id,
      };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Network error calling Resend API";
      console.error("[email/resend] Unexpected error:", msg);
      return {
        ok: false,
        configured: true,
        provider: "resend",
        error: msg,
      };
    }
  }

  // Optional SMTP transport (lazy-loaded only if SMTP is explicitly used)
  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT?.trim() || "587") || 587;
  const secure =
    process.env.SMTP_SECURE?.trim() === "true" || port === 465;

  try {
    const { default: nodemailer } = await import("nodemailer");
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!.trim(),
      },
    });

    const info = await transporter.sendMail({
      from: status.fromAddress,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      ...(input.replyTo ? { replyTo: input.replyTo } : {}),
    });

    if (Array.isArray(info.rejected) && info.rejected.length > 0) {
      return {
        ok: false,
        configured: true,
        provider: "smtp",
        error: `Recipient rejected by SMTP server: ${info.rejected.join(", ")}`,
      };
    }

    return {
      ok: true,
      configured: true,
      provider: "smtp",
      messageId: info.messageId,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "SMTP delivery failed";
    console.error("[email/smtp] Delivery failed:", msg);
    return {
      ok: false,
      configured: true,
      provider: "smtp",
      error: msg,
    };
  }
}
