function baseTemplate(content) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f4f4f4; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: #333366; color: #ffffff; padding: 24px; text-align: center; }
    .header h1 { margin: 0; font-size: 20px; letter-spacing: 1px; }
    .header .subtitle { font-size: 12px; opacity: 0.8; margin-top: 4px; }
    .body { padding: 32px 24px; color: #333333; line-height: 1.6; }
    .body h2 { color: #333366; margin-top: 0; }
    .button { display: inline-block; background: #333366; color: #ffffff; padding: 12px 32px; text-decoration: none; border-radius: 4px; margin: 16px 0; }
    .alert-unsafe { background: #dc3545; color: #ffffff; padding: 16px; border-radius: 4px; margin: 16px 0; }
    .alert-attention { background: #ffc107; color: #333333; padding: 16px; border-radius: 4px; margin: 16px 0; }
    .alert-pass { background: #28a745; color: #ffffff; padding: 16px; border-radius: 4px; margin: 16px 0; }
    .info-box { background: #f8f9fa; border-left: 4px solid #333366; padding: 16px; margin: 16px 0; }
    .footer { background: #f8f9fa; padding: 16px 24px; font-size: 12px; color: #666666; text-align: center; border-top: 1px solid #e0e0e0; }
    table.details { width: 100%; border-collapse: collapse; margin: 16px 0; }
    table.details td { padding: 8px 12px; border-bottom: 1px solid #e0e0e0; }
    table.details td:first-child { font-weight: bold; color: #555; width: 40%; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>USPS VEHICLE INSPECTION</h1>
      <div class="subtitle">Automated Inspection Management System</div>
    </div>
    <div class="body">
      ${content}
    </div>
    <div class="footer">
      <p>This is an automated message from the USPS Vehicle Inspection System.</p>
      <p>Do not reply to this email. For support, contact your fleet manager.</p>
      <p>&copy; ${new Date().getFullYear()} United States Postal Service</p>
    </div>
  </div>
</body>
</html>`;
}

const templates = {
  welcome({ user, verificationUrl }) {
    return {
      subject: 'Welcome to USPS Vehicle Inspection System - Verify Your Email',
      html: baseTemplate(`
        <h2>Welcome, ${user.first_name || user.firstName}!</h2>
        <p>Your account has been created for the USPS Vehicle Inspection System.</p>
        <table class="details">
          <tr><td>Employee ID</td><td>${user.employee_id || user.employeeId}</td></tr>
          <tr><td>Email</td><td>${user.email}</td></tr>
          <tr><td>Role</td><td>${(user.role || 'driver').replace('_', ' ').toUpperCase()}</td></tr>
        </table>
        <p>Please verify your email address to activate your account:</p>
        <p style="text-align: center;">
          <a href="${verificationUrl}" class="button">Verify Email Address</a>
        </p>
        <p style="font-size: 12px; color: #666;">This verification link expires in 24 hours. If you did not create this account, please contact your administrator.</p>
      `),
    };
  },

  passwordReset({ user, resetUrl }) {
    return {
      subject: 'USPS Vehicle Inspection - Password Reset Request',
      html: baseTemplate(`
        <h2>Password Reset Request</h2>
        <p>Hello ${user.first_name || user.firstName},</p>
        <p>We received a request to reset your password. Click the button below to set a new password:</p>
        <p style="text-align: center;">
          <a href="${resetUrl}" class="button">Reset Password</a>
        </p>
        <div class="info-box">
          <strong>Security Notice:</strong> This link expires in 1 hour. If you did not request a password reset, please ignore this email and ensure your account is secure.
        </div>
      `),
    };
  },

  inspectionAlert({ user, inspection }) {
    const statusClass = {
      UNSAFE: 'alert-unsafe',
      ATTENTION: 'alert-attention',
      PASS: 'alert-pass',
    }[inspection.status] || 'info-box';

    const issuesList = (inspection.issues || [])
      .map((i) => `<li><strong>${i.issue}</strong> (${i.severity}) - ${i.location}</li>`)
      .join('');

    return {
      subject: `Vehicle Inspection ${inspection.status}: ${inspection.vehicle_id}`,
      html: baseTemplate(`
        <h2>Vehicle Inspection Report</h2>
        <div class="${statusClass}">
          <strong>Status: ${inspection.status}</strong>
        </div>
        <table class="details">
          <tr><td>Vehicle ID</td><td>${inspection.vehicle_id}</td></tr>
          <tr><td>Inspector</td><td>${user.first_name || user.firstName} ${user.last_name || user.lastName}</td></tr>
          <tr><td>Date</td><td>${new Date(inspection.created_at).toLocaleString()}</td></tr>
          ${inspection.route_number ? `<tr><td>Route</td><td>${inspection.route_number}</td></tr>` : ''}
        </table>
        ${inspection.summary ? `<p><strong>Summary:</strong> ${inspection.summary}</p>` : ''}
        ${issuesList ? `<h3>Issues Found:</h3><ul>${issuesList}</ul>` : '<p>No issues found.</p>'}
        ${inspection.status === 'UNSAFE' ? '<div class="info-box"><strong>Action Required:</strong> This vehicle must not be operated until all safety issues are resolved.</div>' : ''}
      `),
    };
  },

  supervisorReview({ supervisor, inspection, inspector }) {
    return {
      subject: `Review Required: Vehicle ${inspection.vehicle_id} Inspection`,
      html: baseTemplate(`
        <h2>Inspection Review Required</h2>
        <p>Hello ${supervisor.first_name || supervisor.firstName},</p>
        <p>A new vehicle inspection requires your review:</p>
        <table class="details">
          <tr><td>Vehicle ID</td><td>${inspection.vehicle_id}</td></tr>
          <tr><td>Inspector</td><td>${inspector.first_name || inspector.firstName} ${inspector.last_name || inspector.lastName}</td></tr>
          <tr><td>Status</td><td>${inspection.status}</td></tr>
          <tr><td>Date</td><td>${new Date(inspection.created_at).toLocaleString()}</td></tr>
          <tr><td>Issues</td><td>${(inspection.issues || []).length} found</td></tr>
        </table>
        <p>Please review this inspection at your earliest convenience.</p>
      `),
    };
  },

  reportSummary({ user, report }) {
    return {
      subject: `Inspection Report Summary - ${report.period}`,
      html: baseTemplate(`
        <h2>Inspection Report Summary</h2>
        <p>Hello ${user.first_name || user.firstName},</p>
        <p>Here is the inspection summary for <strong>${report.period}</strong>:</p>
        <table class="details">
          <tr><td>Total Inspections</td><td>${report.total}</td></tr>
          <tr><td>Passed</td><td>${report.passed || 0}</td></tr>
          <tr><td>Attention Required</td><td>${report.attention || 0}</td></tr>
          <tr><td>Unsafe</td><td>${report.unsafe || 0}</td></tr>
        </table>
        ${report.unsafe > 0 ? '<div class="alert-unsafe"><strong>Alert:</strong> There were UNSAFE inspections during this period. Please review immediately.</div>' : ''}
      `),
    };
  },

  accountLocked({ user }) {
    return {
      subject: 'USPS Vehicle Inspection - Account Locked',
      html: baseTemplate(`
        <h2>Account Security Alert</h2>
        <p>Hello ${user.first_name || user.firstName},</p>
        <div class="alert-attention">
          <strong>Your account has been temporarily locked</strong> due to multiple failed login attempts.
        </div>
        <p>The lock will automatically expire in 30 minutes. If you did not attempt to log in, please contact your administrator immediately.</p>
      `),
    };
  },
};

module.exports = templates;
