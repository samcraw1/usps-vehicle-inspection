const nodemailer = require('nodemailer');
const config = require('../config');
const logger = require('./logger');
const templates = require('../templates/email');

let transporter = null;

function createTransport() {
  const provider = config.email.provider;

  switch (provider) {
    case 'sendgrid':
      return nodemailer.createTransport({
        host: 'smtp.sendgrid.net',
        port: 587,
        auth: {
          user: 'apikey',
          pass: config.email.sendgrid.apiKey,
        },
      });

    case 'ses':
      return nodemailer.createTransport({
        host: `email-smtp.${config.email.ses.region}.amazonaws.com`,
        port: 587,
        secure: false,
        auth: {
          user: config.email.ses.accessKeyId,
          pass: config.email.ses.secretAccessKey,
        },
      });

    case 'smtp':
    default:
      return nodemailer.createTransport({
        host: config.email.smtp.host,
        port: config.email.smtp.port,
        secure: config.email.smtp.secure,
        auth: config.email.smtp.user
          ? { user: config.email.smtp.user, pass: config.email.smtp.password }
          : undefined,
      });
  }
}

function getTransporter() {
  if (!transporter) {
    transporter = createTransport();
  }
  return transporter;
}

async function sendEmail({ to, subject, html, text }) {
  try {
    const transport = getTransporter();
    const result = await transport.sendMail({
      from: `"${config.email.fromName}" <${config.email.from}>`,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''),
    });

    logger.info('Email sent', { to, subject, messageId: result.messageId });
    return { success: true, messageId: result.messageId };
  } catch (err) {
    logger.error('Email send failed', { to, subject, error: err.message });
    return { success: false, error: err.message };
  }
}

async function sendWelcomeEmail(user, verificationToken) {
  const verificationUrl = `${config.apiBaseUrl}/api/auth/verify-email?token=${verificationToken}`;
  const { subject, html } = templates.welcome({ user, verificationUrl });
  return sendEmail({ to: user.email, subject, html });
}

async function sendPasswordResetEmail(user, resetToken) {
  const resetUrl = `${config.apiBaseUrl}/api/auth/reset-password?token=${resetToken}`;
  const { subject, html } = templates.passwordReset({ user, resetUrl });
  return sendEmail({ to: user.email, subject, html });
}

async function sendInspectionAlert(user, inspection) {
  const { subject, html } = templates.inspectionAlert({ user, inspection });
  return sendEmail({ to: user.email, subject, html });
}

async function sendSupervisorReviewRequired(supervisor, inspection, inspector) {
  const { subject, html } = templates.supervisorReview({ supervisor, inspection, inspector });
  return sendEmail({ to: supervisor.email, subject, html });
}

async function sendReportSummary(user, report) {
  const { subject, html } = templates.reportSummary({ user, report });
  return sendEmail({ to: user.email, subject, html });
}

async function verifyConnection() {
  try {
    const transport = getTransporter();
    await transport.verify();
    logger.info('Email transport verified');
    return true;
  } catch (err) {
    logger.warn('Email transport verification failed', { error: err.message });
    return false;
  }
}

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendInspectionAlert,
  sendSupervisorReviewRequired,
  sendReportSummary,
  verifyConnection,
};
