import "server-only";

type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export async function sendEmail(
  message: EmailMessage,
): Promise<
  | { delivered: true }
  | { delivered: false; reason: "not_configured" | "provider_rejected" }
> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    console.error(
      "Email provider is not configured: set RESEND_API_KEY and EMAIL_FROM",
    );
    return { delivered: false, reason: "not_configured" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
  });
  if (!response.ok) {
    console.error("Email provider rejected a message", response.status);
    return { delivered: false, reason: "provider_rejected" };
  }
  return { delivered: true };
}
