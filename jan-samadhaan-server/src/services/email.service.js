const nodemailer = require('nodemailer');
const { Resend } = require('resend');

const SENDER_EMAIL = process.env.SENDER_EMAIL || '';
const SENDER_PASSWORD = process.env.SENDER_PASSWORD || '';
const SENDER_NAME = process.env.SENDER_NAME || 'भारत ई-शिकायत प्रणाली | Bharat E-Grievance';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';

// Initialize Nodemailer transporter if Gmail credentials are provided
let nodemailerTransporter = null;
if (SENDER_EMAIL && SENDER_PASSWORD) {
    try {
        nodemailerTransporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: SENDER_EMAIL,
                pass: SENDER_PASSWORD,
            },
        });
        console.log(`📧 Nodemailer SMTP initialized with: ${SENDER_EMAIL}`);
    } catch (e) {
        console.warn('⚠️  Failed to create Nodemailer transport:', e.message);
    }
}

// Initialize Resend if key is provided
let resendClient = null;
if (RESEND_API_KEY) {
    try {
        resendClient = new Resend(RESEND_API_KEY);
        console.log('📧 Resend API client initialized');
    } catch (e) {
        console.warn('⚠️  Failed to create Resend client:', e.message);
    }
}

/**
 * Unified Email Dispatcher with Multi-transport Fallback
 */
async function sendEmail(toEmail, subject, htmlContent) {
    if (!toEmail) return false;

    // Transport 1: Nodemailer (Gmail SMTP)
    if (nodemailerTransporter) {
        try {
            const info = await nodemailerTransporter.sendMail({
                from: `"${SENDER_NAME}" <${SENDER_EMAIL}>`,
                to: toEmail,
                subject,
                html: htmlContent,
            });
            console.log(`✅ Email delivered to ${toEmail} via Nodemailer (MessageId: ${info.messageId})`);
            return true;
        } catch (smtpErr) {
            console.warn(`⚠️  Nodemailer delivery error to ${toEmail}: ${smtpErr.message}`);
        }
    }

    // Transport 2: Resend API
    if (resendClient) {
        try {
            const { data, error } = await resendClient.emails.send({
                from: `${SENDER_NAME} <onboarding@resend.dev>`,
                to: [toEmail],
                subject,
                html: htmlContent,
            });
            if (!error) {
                console.log(`✅ Email delivered to ${toEmail} via Resend (ID: ${data.id})`);
                return true;
            }
        } catch (resendErr) {
            console.warn(`⚠️  Resend delivery error to ${toEmail}: ${resendErr.message}`);
        }
    }

    // Transport 3: Console Mock (Guarantees zero-failure in development/hackathons)
    console.log(`\n📨 [MOCK EMAIL DISPATCH]`);
    console.log(`  To:      ${toEmail}`);
    console.log(`  Subject: ${subject}`);
    console.log(`  Status:  Simulated delivery (set valid SMTP credentials for live sending)\n`);
    return true;
}

function sendEmailAsync(toEmail, subject, htmlContent) {
    setImmediate(() => sendEmail(toEmail, subject, htmlContent));
}

// ── Email Templates ──────────────────────────────────────────────────────────

function getOTPEmailTemplate(otp, phone, purpose = 'Sign In') {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f4f6fb; }
    .wrapper { max-width: 540px; margin: 24px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .tricolor { height: 6px; background: linear-gradient(90deg, #FF9933 33%, #FFFFFF 33%, #FFFFFF 66%, #138808 66%); }
    .header { background: #0a0f1e; color: #ffffff; padding: 28px 24px; text-align: center; }
    .header h1 { margin: 0 0 6px; font-size: 22px; font-weight: 800; color: #FF9933; }
    .header p { margin: 0; font-size: 13px; color: #94a3b8; }
    .body { padding: 32px 28px; color: #1e293b; }
    .otp-card { background: #f8fafc; border: 2px dashed #FF9933; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
    .otp-code { font-size: 34px; font-weight: 900; letter-spacing: 8px; color: #FF9933; font-family: monospace; }
    .badge { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; margin-bottom: 12px; }
    .footer { background: #f8fafc; padding: 18px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="tricolor"></div>
    <div class="header">
      <h1>🇮🇳 Jan Samadhaan</h1>
      <p>भारत ई-शिकायत पोर्टल — Citizen Verification</p>
    </div>
    <div class="body">
      <div class="badge">Purpose: ${purpose}</div>
      <p style="font-size: 15px; line-height: 1.6; margin-top: 0;">
        Hello, please use the One-Time Password (OTP) below to authenticate your mobile number (<strong>${phone}</strong>).
      </p>
      <div class="otp-card">
        <div style="font-size: 12px; text-transform: uppercase; color: #64748b; margin-bottom: 6px;">Your 6-Digit OTP</div>
        <div class="otp-code">${otp}</div>
        <div style="font-size: 12px; color: #ef4444; margin-top: 8px;">⏳ Valid for 5 minutes only</div>
      </div>
      <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
        If you did not request this verification code, please ignore this email. Do not share this OTP with anyone for your privacy and safety.
      </p>
    </div>
    <div class="footer">
      भारत ई-शिकायत प्रणाली • Jan Samadhaan Civic Tech Initiative
    </div>
  </div>
</body>
</html>`;
}

function getComplaintSubmittedTemplate(data) {
    const mapBtn = data.latitude && data.longitude
        ? `<div style="margin-top: 16px;"><a href="https://www.google.com/maps?q=${data.latitude},${data.longitude}" style="background:#138808;color:#fff;padding:8px 16px;border-radius:6px;text-decoration:none;font-weight:600;font-size:13px;display:inline-block;">📍 View Incident Location on Map</a></div>`
        : '';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f4f6fb; }
    .wrapper { max-width: 580px; margin: 24px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .tricolor { height: 6px; background: linear-gradient(90deg, #FF9933 33%, #FFFFFF 33%, #FFFFFF 66%, #138808 66%); }
    .header { background: #0a0f1e; color: #ffffff; padding: 28px 24px; text-align: center; }
    .header h1 { margin: 0 0 4px; font-size: 22px; font-weight: 800; color: #FF9933; }
    .body { padding: 32px 28px; color: #1e293b; }
    .info-grid { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin: 20px 0; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #edf2f7; font-size: 14px; }
    .info-row:last-child { border-bottom: none; }
    .label { color: #64748b; font-weight: 500; }
    .value { font-weight: 700; color: #0f172a; }
    .footer { background: #f8fafc; padding: 18px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="tricolor"></div>
    <div class="header">
      <h1>✅ Grievance Registered</h1>
      <p style="margin: 0; font-size: 13px; color: #94a3b8;">शिकायत सफलतापूर्वक दर्ज की गई</p>
    </div>
    <div class="body">
      <p style="font-size: 15px; margin-top: 0;">
        Dear <strong>${data.citizen_name}</strong>,
      </p>
      <p style="font-size: 14px; color: #475569; line-height: 1.6;">
        Your grievance has been acknowledged and auto-routed to the respective department by our AI engine.
      </p>
      <div class="info-grid">
        <div class="info-row">
          <span class="label">Tracking ID</span>
          <span class="value" style="color: #FF9933; font-family: monospace; font-size: 15px;">${data.tracking_id}</span>
        </div>
        <div class="info-row">
          <span class="label">Assigned Department</span>
          <span class="value">${(data.department || '').replace(/_/g, ' ')}</span>
        </div>
        <div class="info-row">
          <span class="label">Priority Level</span>
          <span class="value">P-${data.priority} (Urgency Score)</span>
        </div>
        <div class="info-row">
          <span class="label">Mandated SLA Deadline</span>
          <span class="value" style="color: #e11d48;">${data.sla_deadline}</span>
        </div>
      </div>
      ${mapBtn}
      <p style="font-size: 13px; color: #64748b; margin-top: 24px; line-height: 1.5;">
        You can track the live status anytime on the Jan Samadhaan portal using your tracking ID or registered mobile number.
      </p>
    </div>
    <div class="footer">
      भारत ई-शिकायत प्रणाली • Transparent & Accountable Governance
    </div>
  </div>
</body>
</html>`;
}

function getStatusUpdateTemplate(complaint, newStatus, resolutionProofUrl) {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f4f6fb; }
    .wrapper { max-width: 580px; margin: 24px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .tricolor { height: 6px; background: linear-gradient(90deg, #FF9933 33%, #FFFFFF 33%, #FFFFFF 66%, #138808 66%); }
    .header { background: #0a0f1e; color: #ffffff; padding: 24px; text-align: center; }
    .body { padding: 32px 28px; color: #1e293b; }
    .status-badge { display: inline-block; padding: 6px 16px; border-radius: 20px; font-weight: 700; font-size: 14px; background: #dcfce7; color: #166534; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="tricolor"></div>
    <div class="header">
      <h2 style="margin: 0; color: #FF9933;">🔔 Status Update: ${complaint._id}</h2>
    </div>
    <div class="body">
      <p>Dear <strong>${complaint.citizen_name}</strong>,</p>
      <p>The status of your grievance has been updated to:</p>
      <p><span class="status-badge">${newStatus}</span></p>
      ${complaint.resolution_summary ? `<div style="background:#f8fafc;padding:16px;border-left:4px solid #138808;border-radius:6px;margin:20px 0;"><strong style="color:#138808;">Action Taken:</strong> ${complaint.resolution_summary}</div>` : ''}
      <p style="font-size: 13px; color: #64748b;">Visit the portal to view full details and provide your feedback rating.</p>
    </div>
  </div>
</body>
</html>`;
}

module.exports = {
    sendEmail,
    sendEmailAsync,
    getOTPEmailTemplate,
    getComplaintSubmittedTemplate,
    getStatusUpdateTemplate,
};
