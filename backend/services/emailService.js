const { getTransporter, isSmtpConfigured } = require('../config/mailer');

const formatEventDate = (dateValue) => {
  try {
    return new Date(dateValue).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return String(dateValue);
  }
};

const sendRegistrationConfirmationEmail = async ({
  to,
  participantName,
  event,
  registrationId,
  ticketCategoryName,
  qrCodeDataUrl,
}) => {
  const transporter = getTransporter();
  const from = process.env.EMAIL_FROM || '"Eventify" <noreply@eventify.app>';
  const formattedDate = formatEventDate(event.eventDate);
  const locationText =
    event.mode === 'online'
      ? `Online Event${event.venue ? ` (${event.venue})` : ''}`
      : event.venue;

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
      <div style="background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden;">
        <div style="background: #4f46e5; padding: 24px; color: #ffffff;">
          <h1 style="margin: 0; font-size: 22px;">Registration Confirmed!</h1>
          <p style="margin: 6px 0 0; opacity: 0.9; font-size: 14px;">Your free pass for ${event.title} is ready.</p>
        </div>
        <div style="padding: 24px; color: #1e293b;">
          <p style="margin-top: 0;">Hi <strong>${participantName}</strong>,</p>
          <p>Thank you for registering for <strong>${event.title}</strong>. Below are your ticket details:</p>

          <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: #f8fafc; border-radius: 8px;">
            <tr>
              <td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Registration ID</td>
              <td style="padding: 10px 14px; font-weight: 700; color: #0f172a;">${registrationId}</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Ticket Category</td>
              <td style="padding: 10px 14px; font-weight: 600; color: #4f46e5;">${ticketCategoryName} (FREE)</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Event Date</td>
              <td style="padding: 10px 14px; color: #0f172a;">${formattedDate} (${event.startTime} - ${event.endTime})</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; color: #64748b; font-size: 13px;">Location</td>
              <td style="padding: 10px 14px; color: #0f172a;">${locationText}</td>
            </tr>
          </table>

          ${
            qrCodeDataUrl
              ? `<div style="text-align: center; margin: 24px 0;">
                   <p style="font-size: 13px; color: #64748b; margin-bottom: 8px;">Present this QR Code at check-in:</p>
                   <img src="cid:ticket-qr" alt="Ticket QR Code" style="width: 160px; height: 160px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px;" />
                 </div>`
              : ''
          }

          <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">
            Organized by ${event.organizerName} &bull; Contact: ${event.contactEmail}
          </p>
        </div>
      </div>
    </div>
  `;

  const attachments = [];
  if (qrCodeDataUrl && qrCodeDataUrl.startsWith('data:image/png;base64,')) {
    attachments.push({
      filename: `${registrationId}-ticket-qr.png`,
      content: qrCodeDataUrl.split('base64,')[1],
      encoding: 'base64',
      cid: 'ticket-qr',
    });
  }

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject: `Ticket Confirmed: ${event.title} [${registrationId}]`,
      html,
      attachments,
    });

    if (!isSmtpConfigured && process.env.NODE_ENV !== 'test') {
      console.log(`[Email Fallback] Confirmation prepared for ${to} (Reg ID: ${registrationId})`);
    }
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error('Failed to send confirmation email:', error.message);
    return { sent: false, error: error.message };
  }
};

module.exports = { sendRegistrationConfirmationEmail };
