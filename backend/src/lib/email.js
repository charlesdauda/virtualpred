import { Resend } from "resend";
import { env } from "../config/env.js";

let resend;

function getResend() {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return null;
  }

  resend ??= new Resend(env.RESEND_API_KEY);
  return resend;
}

function escapeHtml(value) {
  const replacements = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

export async function sendEmail({ to, subject, text, html }) {
  const client = getResend();

  if (!client) {
    console.warn("Email skipped: Resend settings are not configured.");
    return false;
  }

  const { error } = await client.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });

  if (error) {
    throw new Error(`Resend could not send the email: ${error.message}`);
  }

  return true;
}

export async function sendPaymentSubmittedEmail(user, payment) {
  const firstName = user.fullName.trim().split(/\s+/)[0];
  const amount = (payment.amountPesewas / 100).toFixed(2);

  return sendEmail({
    to: user.email,
    subject: `Payment received for review · ${payment.paymentReference}`,
    text:
      `Hi ${firstName}, we received your Telecel payment submission for ` +
      `GH₵${amount}. Reference: ${payment.paymentReference}. ` +
      "We’ll email you after review.",
    html: `
      <p>Hi ${escapeHtml(firstName)},</p>
      <p>We received your Telecel payment details for
      <strong>GH₵${amount}</strong>.</p>
      <p>Reference: <strong>${escapeHtml(payment.paymentReference)}</strong></p>
      <p>Your payment is pending review. We’ll email you when it has been
      approved or declined.</p>
    `,
  });
}

export async function sendPaymentDecisionEmail(user, payment) {
  const firstName = user.fullName.trim().split(/\s+/)[0];
  const amount = (payment.amountPesewas / 100).toFixed(2);

  if (payment.status === "approved") {
    const award =
      payment.accessDays > 0
        ? `Unlimited screenshot predictions for ${payment.accessDays} days`
        : `${payment.credits} credits`;

    return sendEmail({
      to: user.email,
      subject: `Payment approved · ${payment.paymentReference}`,
      text:
        `Hi ${firstName}, your payment of GH₵${amount} was approved. ` +
        `${award} is now available on your account. ` +
        `Reference: ${payment.paymentReference}.`,
      html: `
        <p>Hi ${escapeHtml(firstName)},</p>
        <p>Your payment of <strong>GH₵${amount}</strong> has been approved.</p>
        <p><strong>${escapeHtml(award)}</strong> is now available on your
        account.</p>
        <p>Reference: ${escapeHtml(payment.paymentReference)}</p>
      `,
    });
  }

  const note = payment.reviewNote || "Please contact support for help.";

  return sendEmail({
    to: user.email,
    subject: `Payment needs attention · ${payment.paymentReference}`,
    text:
      `Hi ${firstName}, we could not approve your payment submission. ` +
      `${note} Reference: ${payment.paymentReference}.`,
    html: `
      <p>Hi ${escapeHtml(firstName)},</p>
      <p>We could not approve this payment submission.</p>
      <p>${escapeHtml(note)}</p>
      <p>Reference: ${escapeHtml(payment.paymentReference)}</p>
    `,
  });
}

export async function sendAdminPasswordResetEmail(admin, token) {
  const resetLink =
    `${env.APP_URL}/admin/reset-password?token=${encodeURIComponent(token)}`;

  return sendEmail({
    to: admin.email,
    subject: "Reset your VirtualPred admin password",
    text:
      `Use this link within 30 minutes to reset your admin password: ` +
      resetLink,
    html: `
      <p>A password reset was requested for your VirtualPred admin account.</p>
      <p><a href="${resetLink}">Reset admin password</a></p>
      <p>This link expires in 30 minutes. If you didn’t request it, ignore
      this email.</p>
    `,
  });
}

export async function sendUserPasswordResetEmail(user, token) {
  const firstName = user.fullName.trim().split(/\s+/)[0];
  const resetLink =
    `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;

  return sendEmail({
    to: user.email,
    subject: "Reset your VirtualPred password",
    text:
      `Hi ${firstName}, use this link within 30 minutes to reset your ` +
      `VirtualPred password: ${resetLink}\n\n` +
      "If you didn’t request this, you can ignore this email.",
    html: `
      <p>Hi ${escapeHtml(firstName)},</p>
      <p>Use this link within 30 minutes to reset your VirtualPred password:</p>
      <p><a href="${escapeHtml(resetLink)}">Reset your password</a></p>
      <p>If you didn’t request this, you can ignore this email.</p>
    `,
  });
}