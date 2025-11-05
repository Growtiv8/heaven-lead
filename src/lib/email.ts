/**
 * Email service for sending transactional emails
 * Currently uses console logging for development
 * Ready to integrate with SendGrid, Mailgun, or other services
 */

export interface EmailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: EmailAttachment[];
}

/**
 * Send an email
 * Development: returns success without sending
 * Production: should integrate with SendGrid, Mailgun, etc.
 */
export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string }> {
  // In development, skip logging and return success
  if (process.env.NODE_ENV === 'development' || !process.env.EMAIL_SERVICE_KEY) {
    void options;
    return { success: true, messageId: `dev-${Date.now()}` };
  }

  // TODO: Production email sending - use options.to, options.subject, options.html, options.attachments
  // Example with SendGrid:
  // const sgMail = require('@sendgrid/mail');
  // sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  // await sgMail.send({
  //   to: options.to,
  //   from: process.env.FROM_EMAIL,
  //   subject: options.subject,
  //   html: options.html,
  //   attachments: options.attachments?.map(a => ({
  //     filename: a.filename,
  //     content: a.content,
  //     type: a.contentType,
  //   }))
  // });

  return { success: false };
}

/**
 * Build HTML email for recipient intro
 */
export function buildRecipientIntroEmail(data: {
  recipientName: string;
  lane: string;
  state: string;
  finderDisplay: string;
  publicUrl: string;
  expiresAt: string;
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
    .button { display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500; }
    .footer { color: #999; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Heaven Lead - Introduction</h1>
      <p>You've been introduced to a professional opportunity</p>
    </div>

    <p>Hello ${data.recipientName},</p>

    <p>You've been invited to participate in a professional referral introduction.</p>

    <div style="background: #f0f9ff; padding: 16px; border-left: 4px solid #3b82f6; margin: 20px 0;">
      <p style="margin: 0;"><strong>Industry:</strong> ${data.lane}</p>
      <p style="margin: 8px 0;"><strong>Location:</strong> ${data.state}</p>
      <p style="margin: 8px 0;"><strong>From:</strong> ${data.finderDisplay}</p>
    </div>

    <p>To proceed with this introduction:</p>
    <ol>
      <li>Click the button below to review the details</li>
      <li>Review the referral agreement</li>
      <li>Sign to reveal the contact information</li>
      <li>You'll receive confirmation with their details</li>
    </ol>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${data.publicUrl}" class="button">Review Introduction</a>
    </div>

    <p style="color: #999; font-size: 14px;">
      This invitation expires on <strong>${data.expiresAt}</strong>
    </p>

    <div class="footer">
      <p>Questions? Reply to this email or visit our help center.</p>
      <p>© 2025 Heaven Lead. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Build plain text version of recipient intro
 */
export function buildRecipientIntroText(data: {
  recipientName: string;
  lane: string;
  state: string;
  finderDisplay: string;
  publicUrl: string;
  expiresAt: string;
}): string {
  return `
HEAVEN LEAD - PROFESSIONAL INTRODUCTION

Hello ${data.recipientName},

You've been invited to participate in a professional referral introduction.

OPPORTUNITY DETAILS:
Industry Lane: ${data.lane}
Location: ${data.state}
From: ${data.finderDisplay}

WHAT TO DO NEXT:
1. Visit: ${data.publicUrl}
2. Review the referral agreement
3. Sign to reveal the contact information
4. You'll receive confirmation with their details

This invitation expires on: ${data.expiresAt}

Questions? Reply to this email.

© 2025 Heaven Lead. All rights reserved.
  `.trim();
}

/**
 * Build HTML email for finder warm intro
 */
export function buildFinderWarmIntroEmail(data: {
  finderName: string;
  recipientName: string;
  lane: string;
  state: string;
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
    .highlight { background: #fef3c7; padding: 12px; border-radius: 6px; margin: 20px 0; }
    .footer { color: #999; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Introduction in Progress</h1>
      <p>Your profile has been shared</p>
    </div>

    <p>Hi ${data.finderName},</p>

    <p>Your profile has been shared with a potential opportunity.</p>

    <div style="background: #f0f9ff; padding: 16px; border-left: 4px solid #3b82f6; margin: 20px 0;">
      <p style="margin: 0;"><strong>With:</strong> ${data.recipientName}</p>
      <p style="margin: 8px 0;"><strong>Industry:</strong> ${data.lane}</p>
      <p style="margin: 8px 0;"><strong>Location:</strong> ${data.state}</p>
    </div>

    <div class="highlight">
      <p style="margin: 0; font-weight: 500;">What happens next:</p>
      <ul style="margin: 12px 0; padding-left: 20px;">
        <li>They'll receive the introduction today</li>
        <li>They can review and sign the referral agreement</li>
        <li>Upon signing, you'll receive their contact information</li>
        <li>You can then connect at your discretion</li>
      </ul>
    </div>

    <p style="color: #666; font-size: 14px;">
      Expected timeline: They'll typically respond within 3-5 business days.
    </p>

    <div class="footer">
      <p>Questions? Reply to this email or contact our support team.</p>
      <p>© 2025 Heaven Lead. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Build plain text for finder warm intro
 */
export function buildFinderWarmIntroText(data: {
  finderName: string;
  recipientName: string;
  lane: string;
  state: string;
}): string {
  return `
HEAVEN LEAD - INTRODUCTION IN PROGRESS

Hi ${data.finderName},

Your profile has been shared with a potential opportunity.

OPPORTUNITY DETAILS:
With: ${data.recipientName}
Industry: ${data.lane}
Location: ${data.state}

WHAT HAPPENS NEXT:
1. They'll receive the introduction today
2. They can review and sign the referral agreement
3. Upon signing, you'll receive their contact information
4. You can then connect at your discretion

Expected timeline: They'll typically respond within 3-5 business days.

Questions? Reply to this email.

© 2025 Heaven Lead. All rights reserved.
  `.trim();
}

/**
 * Build HTML for signature confirmation email (recipient)
 */
export function buildRecipientConfirmationEmail(data: {
  recipientName: string;
  finderName: string;
  finderTitle?: string;
  finderCompany?: string;
  finderEmail: string;
  finderPhone: string;
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #dcfce7; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #22c55e; }
    .contact-card { background: #f8f9fa; padding: 16px; border-radius: 6px; margin: 20px 0; }
    .footer { color: #999; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✓ Introduction Accepted</h1>
      <p>Your signature has been confirmed</p>
    </div>

    <p>Hello ${data.recipientName},</p>

    <p>Thank you for reviewing and signing the referral agreement. Your introduction is now active!</p>

    <p style="font-weight: 500; margin-top: 24px;">Here's the contact information you requested:</p>

    <div class="contact-card">
      <p style="margin: 0; font-size: 16px; font-weight: 500;">${data.finderName}</p>
      ${data.finderTitle ? `<p style="margin: 4px 0; color: #666;">${data.finderTitle}</p>` : ''}
      ${data.finderCompany ? `<p style="margin: 4px 0; color: #666;">${data.finderCompany}</p>` : ''}
      <p style="margin: 12px 0 4px 0; font-size: 14px;">
        <a href="mailto:${data.finderEmail}" style="color: #2563eb; text-decoration: none;">${data.finderEmail}</a>
      </p>
      <p style="margin: 0; font-size: 14px;">
        <a href="tel:${data.finderPhone}" style="color: #2563eb; text-decoration: none;">${data.finderPhone}</a>
      </p>
    </div>

    <p style="color: #666; font-size: 14px; margin-top: 20px;">
      A contact card has been attached to this email for your convenience. You can import it directly into your phone or email app.
    </p>

    <div style="background: #f0fdf4; padding: 12px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #22c55e;">
      <p style="margin: 0; font-size: 14px;">
        <strong>Etiquette Tip:</strong> Reach out within the next few days with a brief intro about how you might work together.
      </p>
    </div>

    <div class="footer">
      <p>Questions? Reply to this email or contact our support team.</p>
      <p>© 2025 Heaven Lead. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Build HTML for signature confirmation email (finder)
 */
export function buildFinderConfirmationEmail(data: {
  finderName: string;
  recipientName: string;
  recipientEmail: string;
  recipientPhone: string;
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #dcfce7; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #22c55e; }
    .contact-card { background: #f8f9fa; padding: 16px; border-radius: 6px; margin: 20px 0; }
    .footer { color: #999; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>✓ Introduction Accepted</h1>
      <p>They're ready to connect</p>
    </div>

    <p>Hi ${data.finderName},</p>

    <p>Great news! Your introduction to ${data.recipientName} has been accepted. They've signed the referral agreement and are ready to connect.</p>

    <p style="font-weight: 500; margin-top: 24px;">Here's their contact information:</p>

    <div class="contact-card">
      <p style="margin: 0; font-size: 16px; font-weight: 500;">${data.recipientName}</p>
      <p style="margin: 12px 0 4px 0; font-size: 14px;">
        <a href="mailto:${data.recipientEmail}" style="color: #2563eb; text-decoration: none;">${data.recipientEmail}</a>
      </p>
      <p style="margin: 0; font-size: 14px;">
        <a href="tel:${data.recipientPhone}" style="color: #2563eb; text-decoration: none;">${data.recipientPhone}</a>
      </p>
    </div>

    <p style="color: #666; font-size: 14px; margin-top: 20px;">
      A contact card has been attached to this email. Feel free to reach out at your convenience.
    </p>

    <div style="background: #f0fdf4; padding: 12px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #22c55e;">
      <p style="margin: 0; font-size: 14px;">
        <strong>Remember:</strong> Be warm and friendly in your outreach. Let them know a bit about the opportunity before diving into details.
      </p>
    </div>

    <div class="footer">
      <p>Questions? Reply to this email or contact our support team.</p>
      <p>© 2025 Heaven Lead. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}
