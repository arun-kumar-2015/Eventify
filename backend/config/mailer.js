const nodemailer = require('nodemailer');

const isSmtpConfigured = Boolean(
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
);

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  if (isSmtpConfigured) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    // Fallback transport for local/test environments without SMTP credentials
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return transporter;
};

module.exports = { getTransporter, isSmtpConfigured };
