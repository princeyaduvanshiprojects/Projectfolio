function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface InvitationEmailParams {
  inviterName: string;
  projectTitle: string;
  role: string;
  contributionDescription: string;
  inviteUrl: string;
  expiresAtIso?: string | null;
}

export function buildCollaboratorInvitationEmail(params: InvitationEmailParams): {
  subject: string;
  html: string;
  text: string;
} {
  const {
    inviterName,
    projectTitle,
    role,
    contributionDescription,
    inviteUrl,
    expiresAtIso,
  } = params;

  const subject = `${inviterName} invited you to collaborate on "${projectTitle}" on ProjectFolio`;

  const expiryLine = expiresAtIso
    ? `This invitation expires on ${new Date(expiresAtIso).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}.`
    : "Sign in or create an account with this email address to respond.";

  const text = [
    `Hi,`,
    ``,
    `${inviterName} invited you to join "${projectTitle}" on ProjectFolio as ${role}.`,
    ``,
    `Contribution summary:`,
    contributionDescription,
    ``,
    `Open your invitation:`,
    inviteUrl,
    ``,
    expiryLine,
    ``,
    `If you weren't expecting this invitation, you can safely ignore or decline it.`,
    `— ProjectFolio (https://www.projectfolio.store)`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#0b1120;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e2e8f0;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b1120;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#111827;border:1px solid #1f2937;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 28px 20px;border-bottom:1px solid #1f2937;">
                <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#38bdf8;">ProjectFolio Collaboration Invite</p>
                <h1 style="margin:0;font-size:22px;line-height:1.3;font-weight:700;color:#f8fafc;">You&apos;re invited to collaborate</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;font-size:15px;line-height:1.6;color:#cbd5e1;">
                <p style="margin:0 0 16px;">
                  <strong style="color:#f8fafc;">${escapeHtml(inviterName)}</strong> invited you to join
                  <strong style="color:#f8fafc;">${escapeHtml(projectTitle)}</strong> on ProjectFolio.
                </p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;background-color:#0f172a;border:1px solid #1e293b;border-radius:12px;">
                  <tr>
                    <td style="padding:16px;">
                      <p style="margin:0 0 6px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#94a3b8;">Assigned Role</p>
                      <p style="margin:0 0 12px;font-size:15px;font-weight:600;color:#38bdf8;">${escapeHtml(role)}</p>
                      <p style="margin:0 0 6px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#94a3b8;">Contribution</p>
                      <p style="margin:0;font-size:14px;color:#e2e8f0;">${escapeHtml(contributionDescription)}</p>
                    </td>
                  </tr>
                </table>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 20px;">
                  <tr>
                    <td style="border-radius:10px;background-color:#10b981;">
                      <a href="${escapeHtml(inviteUrl)}" target="_blank" rel="noreferrer" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#052e16;text-decoration:none;">
                        Review &amp; Accept Invitation
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 12px;font-size:13px;color:#94a3b8;">
                  ${escapeHtml(expiryLine)}
                </p>
                <p style="margin:0;font-size:12px;color:#64748b;word-break:break-all;">
                  Direct link: <a href="${escapeHtml(inviteUrl)}" style="color:#38bdf8;">${escapeHtml(inviteUrl)}</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;border-top:1px solid #1f2937;font-size:12px;color:#64748b;">
                Public contributor credit appears on the project only after you accept. If you did not expect this invite, you can safely ignore this email.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}
