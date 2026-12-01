import nodemailer from 'nodemailer';

/**
 * In-memory sink for automated testing verification
 * (Accessible in test suites to assert email dispatch without external SMTP)
 */
export const testEmailDeliveryStore = {
  lastDispatched: null,
  forceFail: false,
  simulateMissingCredentials: false,
};

/**
 * Creates a Nodemailer SMTP transporter using environment variables.
 * Returns null if SMTP configuration is absent.
 */
const createTransporter = () => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }
  return null;
};

/**
 * Send an email using configured SMTP or safe test harness.
 * STRICT: Zero fake-success fallback. Throws explicit errors on failure.
 *
 * @param {Object} params
 * @param {string} params.to
 * @param {string} params.subject
 * @param {string} params.html
 * @param {string} [params.text]
 * @returns {Promise<{success: boolean, messageId: string}>}
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  if (testEmailDeliveryStore.forceFail) {
    const err = new Error('Email delivery failed: Network connection to mail gateway timed out.');
    err.statusCode = 502;
    throw err;
  }

  // Enforce credentials check in production, or when explicitly tested
  if (testEmailDeliveryStore.simulateMissingCredentials || (process.env.NODE_ENV !== 'test' && process.env.OTP_TEST_MODE !== 'true')) {
    const transporter = createTransporter();
    if (!transporter) {
      const err = new Error(
        'Email service configuration error: SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASSWORD) are not configured. Please configure your email provider.'
      );
      err.statusCode = 503;
      throw err;
    }
  }

  // Safe automated test mode harness
  if (process.env.NODE_ENV === 'test' || process.env.OTP_TEST_MODE === 'true') {
    testEmailDeliveryStore.lastDispatched = {
      to,
      subject,
      html,
      dispatchedAt: new Date(),
    };
    return {
      success: true,
      messageId: `mock_test_msg_${Date.now()}`,
    };
  }

  const transporter = createTransporter();
  if (!transporter) {
    const err = new Error(
      'Email service configuration error: SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASSWORD) are not configured. Please configure your email provider.'
    );
    err.statusCode = 503;
    throw err;
  }

  try {
    const fromAddress = process.env.EMAIL_FROM || process.env.SMTP_USER || 'noreply@gayajiimart.com';
    const info = await transporter.sendMail({
      from: `"Gaya Jii Mart" <${fromAddress}>`,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''),
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error(`Email dispatch error to ${to}:`, error.message);
    const err = new Error(`Failed to deliver email: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
};

/**
 * Generate a branded, responsive HTML template for Gaya Jii Mart OTP
 *
 * @param {Object} params
 * @param {string} params.otp 6-digit verification code
 * @param {'CUSTOMER'|'ADMIN'} params.panel Target panel
 * @returns {string} HTML markup
 */
export const buildOtpEmailTemplate = ({ otp, panel }) => {
  const isPanelAdmin = panel === 'ADMIN';
  const panelTitle = isPanelAdmin ? 'Admin Security Portal' : 'Customer Account';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Gaya Jii Mart Verification Code</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #fdf8fc; margin: 0; padding: 24px; color: #400849;">
  <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #E7B0DE; overflow: hidden; box-shadow: 0 4px 20px rgba(64, 8, 73, 0.08);">
    <!-- Brand Header -->
    <div style="background: #400849; padding: 28px 24px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px;">
        Gaya Jii <span style="background: #FF5A0A; padding: 2px 8px; border-radius: 6px; font-size: 14px;">MART</span>
      </h1>
      <p style="color: #E7B0DE; margin: 6px 0 0; font-size: 13px; font-weight: 600;">
        ${panelTitle} • Secure Verification
      </p>
    </div>

    <!-- Body Content -->
    <div style="padding: 32px 24px; text-align: center;">
      <h2 style="color: #400849; font-size: 18px; margin: 0 0 12px; font-weight: 800;">
        Your Login Verification Code
      </h2>
      <p style="color: #555555; font-size: 14px; margin: 0 0 24px; line-height: 1.5;">
        Use the 6-digit verification code below to complete your sign-in to Gaya Jii Mart:
      </p>

      <!-- Prominent 6-Digit Code Box -->
      <div style="background: #fdf8fc; border: 2px dashed #FF5A0A; border-radius: 14px; padding: 18px 24px; margin: 0 auto 24px; display: inline-block;">
        <span style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #400849; font-family: monospace;">
          ${otp}
        </span>
      </div>

      <p style="color: #FF5A0A; font-weight: 700; font-size: 13px; margin: 0 0 20px;">
        ⏱ Valid for exactly 5 minutes (300 seconds)
      </p>

      <!-- Security Advisory Box -->
      <div style="background: #FFF5F0; border-left: 4px solid #FF5A0A; padding: 12px 16px; text-align: left; border-radius: 0 8px 8px 0; margin-bottom: 24px;">
        <p style="margin: 0; font-size: 12px; color: #7A2800; line-height: 1.4;">
          <strong>Security Notice:</strong> Never share this code with anyone. Gaya Jii Mart employees will never ask for your verification code or password.
        </p>
      </div>

      <p style="color: #888888; font-size: 12px; margin: 0; line-height: 1.4;">
        If you did not request this login code, your account may be targeted. Please secure your email address immediately.
      </p>
    </div>

    <!-- Footer -->
    <div style="background: #fdf8fc; padding: 16px 24px; text-align: center; border-top: 1px solid rgba(231, 176, 222, 0.4);">
      <p style="margin: 0; font-size: 11px; color: #888888;">
        © ${new Date().getFullYear()} Gaya Jii Mart • Gaya's Fresh Grocery & Heritage Tilkut Mart
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();
};

/**
 * Dispatch an OTP code via email
 *
 * @param {Object} params
 * @param {string} params.to
 * @param {string} params.otp
 * @param {'CUSTOMER'|'ADMIN'} params.panel
 * @returns {Promise<{success: boolean, messageId: string}>}
 */
export const sendOtpEmail = async ({ to, otp, panel = 'CUSTOMER' }) => {
  const isPanelAdmin = panel === 'ADMIN';
  const subject = isPanelAdmin
    ? `[Gaya Jii Mart] Admin Portal Verification Code: ${otp}`
    : `[Gaya Jii Mart] Your Login Verification Code: ${otp}`;

  const html = buildOtpEmailTemplate({ otp, panel });
  const result = await sendEmail({ to, subject, html });
  if (testEmailDeliveryStore.lastDispatched) {
    testEmailDeliveryStore.lastDispatched.otp = otp;
  }
  return result;
};
