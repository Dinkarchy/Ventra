const nodemailer = require('nodemailer')
const env = require('../config/env')

let isSmtpConfigured = Boolean(env.SMTP_HOST && env.SMTP_PORT)

function createTransporter() {
  if (isSmtpConfigured) {
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth:
        env.SMTP_USER && env.SMTP_PASS
          ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
          : undefined,
    })
  }

  return nodemailer.createTransport({
    jsonTransport: true,
  })
}

let transporter = createTransporter()

function setTransporterForTest(customTransporter, smtpConfigured = false) {
  transporter = customTransporter
  isSmtpConfigured = Boolean(smtpConfigured)
}

async function sendRegistrationConfirmation({
  to,
  attendeeName,
  eventTitle,
  eventVenue,
  eventStartsAt,
  seats,
  cancellationToken,
}) {
  const cancelUrl = `${env.FRONTEND_URL}/cancel-registration?token=${encodeURIComponent(cancellationToken)}`
  const from = env.SMTP_FROM || 'VENTRA <noreply@ventra.local>'

  const text = [
    `Hi ${attendeeName},`,
    '',
    `Your registration for "${eventTitle}" is confirmed!`,
    `Venue: ${eventVenue}`,
    `Starts at (UTC): ${eventStartsAt}`,
    `Seats: ${seats.join(', ')}`,
    '',
    `Need to cancel? Use this link: ${cancelUrl}`,
  ].join('\n')

  try {
    await transporter.sendMail({
      from,
      to,
      subject: `VENTRA Confirmation: ${eventTitle}`,
      text,
    })
    return isSmtpConfigured ? 'sent' : 'simulated'
  } catch (error) {
    console.error('Confirmation email delivery failed:', error.message)
    return 'failed'
  }
}

module.exports = {
  sendRegistrationConfirmation,
  setTransporterForTest,
}
