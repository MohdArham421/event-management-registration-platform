import nodemailer from 'nodemailer';
import env from '../config/env.js';

let cachedTransporter = null;

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
    return cachedTransporter;
  }

  return null;
}

export async function sendRegistrationConfirmationEmail({
  to,
  participantName,
  eventTitle,
  eventDate,
  startTime,
  venue,
  ticketCategoryName,
  registrationId,
  organizationName,
}) {
  const formattedDate = new Date(eventDate).toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const subject = `Registration Confirmed: ${eventTitle} (${registrationId})`;
  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; color: #0f172a;">
      <h2 style="margin-top: 0; color: #4f46e5;">You're registered for ${eventTitle}!</h2>
      <p>Hi ${participantName},</p>
      <p>Your registration with <strong>${organizationName}</strong> is confirmed. Keep this pass handy on the day of the event.</p>
      <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 6px 0;"><strong>Registration ID:</strong> ${registrationId}</p>
        <p style="margin: 6px 0;"><strong>Ticket Category:</strong> ${ticketCategoryName}</p>
        <p style="margin: 6px 0;"><strong>Date &amp; Time:</strong> ${formattedDate} at ${startTime}</p>
        <p style="margin: 6px 0;"><strong>Venue / Link:</strong> ${venue}</p>
      </div>
      <p style="font-size: 13px; color: #64748b;">This is an automated confirmation from EventDesk.</p>
    </div>
  `;

  try {
    const transporter = await getTransporter();
    if (!transporter) {
      if (env.nodeEnv !== 'test') {
        console.log(`[Email Preview] To: ${to} | Subject: ${subject} | RegID: ${registrationId}`);
      }
      return { sent: false, mode: 'console-fallback' };
    }

    const info = await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      html,
    });

    return { sent: true, messageId: info.messageId, mode: 'smtp' };
  } catch (err) {
    // Registration must succeed even if an external SMTP provider fails temporarily
    console.warn('[MailerWarning] Failed to send confirmation email:', err.message);
    return { sent: false, mode: 'error-ignored', error: err.message };
  }
}

