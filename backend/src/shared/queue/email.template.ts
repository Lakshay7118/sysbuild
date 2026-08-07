import { env } from '../config/env';

export interface WelcomeEmailPayload {
  companyName: string;
  contactPerson: string;
  email: string;
  tempPassword: string;
  slug: string;
}

export interface DeclinedEmailPayload {
  companyName: string;
  contactPerson: string;
  email: string;
  declineReason: string;
}

export interface EmployeeCredentialsEmailPayload {
  companyName: string;
  employeeName: string;
  email: string;
  tempPassword: string;
  slug: string;
}

const BASE_STYLES = `
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #1e293b;
  background-color: #f8fafc;
  margin: 0;
  padding: 0;
`;

export function generateWelcomeEmailHtml(data: WelcomeEmailPayload): string {
  const loginUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/login?next=/${data.slug}`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to BuildFlow ERP</title>
</head>
<body style="${BASE_STYLES}">
  <div style="max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; shadow: 0 10px 25px -5px rgba(0,0,0,0.1);">
    
    <!-- Header / Branding -->
    <div style="background: #0f172a; padding: 32px; text-align: center; border-bottom: 3px solid #2563eb;">
      <div style="display: inline-block; background: #2563eb; color: #ffffff; font-weight: 900; font-size: 20px; padding: 8px 16px; border-radius: 8px; tracking-tight: -0.05em;">
        BF BUILD FLOW
      </div>
      <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 16px 0 4px 0;">Welcome to BuildFlow ERP</h1>
      <p style="color: #94a3b8; font-size: 13px; margin: 0;">Enterprise Construction Management Platform</p>
    </div>

    <!-- Main Content -->
    <div style="padding: 32px;">
      <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 0;">Hello ${data.contactPerson},</p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        Congratulations! Your enquiry for <strong style="color: #0f172a;">${data.companyName}</strong> has been officially approved by our onboarding team. Your isolated multi-tenant ERP workspace is now live and fully provisioned.
      </p>

      <!-- Login Credentials Box -->
      <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px; margin: 24px 0;">
        <h3 style="font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 16px 0;">
          🔑 Your Company Admin Credentials
        </h3>
        
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 120px;">Workspace:</td>
            <td style="padding: 6px 0; font-weight: 700; color: #2563eb;">${data.companyName} (/${data.slug})</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b; font-weight: 600;">User ID / Email:</td>
            <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">${data.email}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Temp Password:</td>
            <td style="padding: 6px 0; font-family: monospace; font-weight: 700; color: #16a34a; font-size: 15px;">${data.tempPassword}</td>
          </tr>
        </table>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 32px 0;">
        <a href="${loginUrl}" style="background: #2563eb; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 800; font-size: 14px; display: inline-block; box-shadow: 0 4px 12px rgba(37,99,235,0.3);">
          Login to BuildFlow ERP &rarr;
        </a>
      </div>

      <!-- Security Notice -->
      <div style="background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; padding: 12px 16px; margin-bottom: 24px;">
        <p style="margin: 0; font-size: 12px; color: #b45309; font-weight: 600;">
          🔒 <strong>Security Notice:</strong> For your security, please change your password immediately after logging in for the first time.
        </p>
      </div>

      <!-- Support Section -->
      <div style="border-top: 1px solid #e2e8f0; pt: 20px; font-size: 12px; color: #64748b;">
        <p style="font-weight: 700; color: #334155; margin: 0 0 4px 0;">Need Assistance?</p>
        <p style="margin: 0;">Contact Support: <a href="mailto:support@buildflow.io" style="color: #2563eb;">support@buildflow.io</a> | +91 (800) 555-0199 | <a href="https://buildflow.io" style="color: #2563eb;">buildflow.io</a></p>
      </div>
    </div>

    <!-- Footer -->
    <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">
      BuildFlow ERP &copy; ${new Date().getFullYear()} — Enterprise Construction SaaS System. All rights reserved.
    </div>

  </div>
</body>
</html>
  `;
}

export function generateDeclinedEmailHtml(data: DeclinedEmailPayload): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>BuildFlow ERP Enquiry Status</title>
</head>
<body style="${BASE_STYLES}">
  <div style="max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; shadow: 0 10px 25px -5px rgba(0,0,0,0.1);">
    
    <!-- Header / Branding -->
    <div style="background: #0f172a; padding: 32px; text-align: center; border-bottom: 3px solid #dc2626;">
      <div style="display: inline-block; background: #dc2626; color: #ffffff; font-weight: 900; font-size: 20px; padding: 8px 16px; border-radius: 8px; tracking-tight: -0.05em;">
        BF BUILD FLOW
      </div>
      <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 16px 0 4px 0;">BuildFlow ERP Enquiry Update</h1>
      <p style="color: #94a3b8; font-size: 13px; margin: 0;">Enterprise Onboarding Review</p>
    </div>

    <!-- Main Content -->
    <div style="padding: 32px;">
      <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 0;">Hello ${data.contactPerson},</p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        Thank you for submitting a Free Trial request for <strong style="color: #0f172a;">${data.companyName}</strong>. Our Super Admin team has completed reviewing your organization's enquiry profile.
      </p>

      <!-- Highlighted Soft Red / Warning Card -->
      <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 20px; margin: 24px 0;">
        <h3 style="font-size: 14px; font-weight: 800; color: #991b1b; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 12px 0;">
          ⚠️ Status Notice & Message
        </h3>
        <p style="font-size: 13px; color: #7f1d1d; line-height: 1.6; margin: 0 0 12px 0;">
          "We appreciate your interest in BuildFlow ERP. After reviewing your enquiry details, we are unable to proceed with tenant workspace approval at this time. Please see the Super Admin's remark below."
        </p>
        <div style="background: #ffffff; border-left: 4px solid #dc2626; padding: 12px; border-radius: 4px; font-size: 13px; color: #1e293b; font-style: italic;">
          <strong>Decline Reason:</strong> "${data.declineReason}"
        </div>
      </div>

      <p style="font-size: 13px; line-height: 1.6; color: #64748b;">
        If you feel this decision was made in error or if your business requirements change, you may submit a revised request or contact our enterprise team directly.
      </p>

      <!-- Support Section -->
      <div style="border-top: 1px solid #e2e8f0; pt: 20px; font-size: 12px; color: #64748b; margin-top: 24px;">
        <p style="font-weight: 700; color: #334155; margin: 0 0 4px 0;">Need Assistance or Clarification?</p>
        <p style="margin: 0;">Contact Onboarding Support: <a href="mailto:support@buildflow.io" style="color: #dc2626;">support@buildflow.io</a> | +91 (800) 555-0199 | <a href="https://buildflow.io" style="color: #dc2626;">buildflow.io</a></p>
      </div>
    </div>

    <!-- Footer -->
    <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">
      BuildFlow ERP &copy; ${new Date().getFullYear()} — Enterprise Construction SaaS System. All rights reserved.
    </div>

  </div>
</body>
</html>
  `;
}

export function generateEmployeeCredentialsEmailHtml(data: EmployeeCredentialsEmailPayload): string {
  const loginUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/login?next=/${data.slug}`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your BuildFlow ERP Login</title>
</head>
<body style="${BASE_STYLES}">
  <div style="max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #e2e8f0;">
    <div style="background: #0f766e; padding: 28px; text-align: center;">
      <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0;">BuildFlow ERP Login Access</h1>
      <p style="color: #ccfbf1; font-size: 13px; margin: 8px 0 0 0;">${data.companyName}</p>
    </div>

    <div style="padding: 30px;">
      <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 0;">Hello ${data.employeeName},</p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        Your employee account has been created for <strong>${data.companyName}</strong>. Use the credentials below to log in to your BuildFlow ERP panel.
      </p>

      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 20px; margin: 22px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 7px 0; color: #64748b; font-weight: 700; width: 130px;">Login Email:</td>
            <td style="padding: 7px 0; font-weight: 800; color: #0f172a;">${data.email}</td>
          </tr>
          <tr>
            <td style="padding: 7px 0; color: #64748b; font-weight: 700;">Temp Password:</td>
            <td style="padding: 7px 0; font-family: monospace; font-weight: 900; color: #0f766e; font-size: 15px;">${data.tempPassword}</td>
          </tr>
          <tr>
            <td style="padding: 7px 0; color: #64748b; font-weight: 700;">Workspace:</td>
            <td style="padding: 7px 0; font-weight: 800; color: #0f172a;">/${data.slug}</td>
          </tr>
        </table>
      </div>

      <div style="text-align: center; margin: 28px 0;">
        <a href="${loginUrl}" style="background: #0f766e; color: #ffffff; text-decoration: none; padding: 13px 28px; border-radius: 9px; font-weight: 800; font-size: 14px; display: inline-block;">
          Login to Panel
        </a>
      </div>

      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px 14px;">
        <p style="margin: 0; font-size: 12px; color: #92400e; font-weight: 700;">
          Security note: please change this temporary password after your first login.
        </p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}
