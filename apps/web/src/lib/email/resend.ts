import { Resend } from 'resend'

if (!process.env.RESEND_API_KEY) {
  console.warn('RESEND_API_KEY is not set — emails will not be sent')
}

export const resend = new Resend(process.env.RESEND_API_KEY ?? 'dummy_key')

export const FROM_EMAIL = process.env.EMAIL_FROM ?? 'Event Sphere <noreply@eventnest.in>'
export const SUPPORT_EMAIL = 'support@eventnest.in'

export interface EmailOptions {
  to: string | string[]
  subject: string
  html: string
  replyTo?: string
}

export async function sendEmail(options: EmailOptions) {
  if (!process.env.RESEND_API_KEY) {
    console.log('[Email suppressed - no RESEND_API_KEY]', options.subject)
    return { success: true, id: 'suppressed' }
  }

  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: options.to,
    subject: options.subject,
    html: options.html,
    replyTo: options.replyTo,
  })

  if (error) {
    console.error('[Resend Error]', error)
    return { error: error.message }
  }

  return { success: true, id: data?.id }
}

export function buildEmailHtml(title: string, body: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f9fafb; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); overflow: hidden; }
    .header { background: #7c3aed; padding: 32px; text-align: center; }
    .header h1 { color: #ffffff; margin: 0; font-size: 24px; }
    .header p { color: #ddd6fe; margin: 8px 0 0; }
    .body { padding: 32px; color: #374151; line-height: 1.6; }
    .button { display: inline-block; background: #7c3aed; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 16px 0; }
    .footer { background: #f9fafb; padding: 24px; text-align: center; color: #9ca3af; font-size: 14px; }
    .footer a { color: #7c3aed; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Event Sphere</h1>
      <p>Your complete event planning platform</p>
    </div>
    <div class="body">
      ${body}
    </div>
    <div class="footer">
      <p>© 2024 Event Sphere. All rights reserved.</p>
      <p><a href="${process.env.NEXT_PUBLIC_APP_URL}">eventnest.in</a> · <a href="${process.env.NEXT_PUBLIC_APP_URL}/support">Support</a></p>
    </div>
  </div>
</body>
</html>
`
}

// Email templates
export const emailTemplates = {
  welcome: (name: string, role: 'customer' | 'vendor') => ({
    subject: 'Welcome to Event Sphere! 🎉',
    html: buildEmailHtml(
      'Welcome to Event Sphere',
      `
      <h2>Welcome, ${name}!</h2>
      <p>We're thrilled to have you on Event Sphere — India's most complete event planning platform.</p>
      ${role === 'customer'
        ? `<p>Start by creating your first event and discovering amazing vendors for it.</p>
           <a href="${process.env.NEXT_PUBLIC_APP_URL}/events/new" class="button">Create Your First Event</a>`
        : `<p>Complete your vendor profile to start receiving inquiries from customers planning amazing events.</p>
           <a href="${process.env.NEXT_PUBLIC_APP_URL}/vendor/profile/edit" class="button">Complete Your Profile</a>`
      }
      <p>If you need any help, our support team is always here for you.</p>
      `
    ),
  }),

  emailVerification: (name: string, verificationUrl: string) => ({
    subject: 'Verify your Event Sphere email',
    html: buildEmailHtml(
      'Verify Your Email',
      `
      <h2>Hi ${name},</h2>
      <p>Please verify your email address to complete your Event Sphere registration.</p>
      <a href="${verificationUrl}" class="button">Verify Email Address</a>
      <p>This link expires in 24 hours. If you didn't create an account, you can safely ignore this email.</p>
      `
    ),
  }),

  newInquiry: (vendorName: string, customerName: string, eventType: string, inquiryUrl: string) => ({
    subject: `New inquiry from ${customerName}`,
    html: buildEmailHtml(
      'New Inquiry Received',
      `
      <h2>New Inquiry, ${vendorName}!</h2>
      <p><strong>${customerName}</strong> has sent you an inquiry for their ${eventType}.</p>
      <p>Respond quickly to increase your chances of getting the booking. Vendors who respond within 2 hours get 3x more bookings.</p>
      <a href="${inquiryUrl}" class="button">View & Respond to Inquiry</a>
      `
    ),
  }),

  quotationReceived: (customerName: string, vendorName: string, amount: string, quotationUrl: string) => ({
    subject: `Quotation received from ${vendorName}`,
    html: buildEmailHtml(
      'Quotation Received',
      `
      <h2>Hi ${customerName},</h2>
      <p><strong>${vendorName}</strong> has sent you a quotation of <strong>${amount}</strong>.</p>
      <p>Review the quotation, compare it with your budget, and accept, negotiate, or decline.</p>
      <a href="${quotationUrl}" class="button">Review Quotation</a>
      `
    ),
  }),

  bookingConfirmed: (name: string, vendorName: string, eventDate: string, bookingNumber: string, bookingUrl: string) => ({
    subject: `Booking confirmed — ${bookingNumber}`,
    html: buildEmailHtml(
      'Booking Confirmed',
      `
      <h2>Booking Confirmed! 🎊</h2>
      <p>Hi ${name},</p>
      <p>Your booking with <strong>${vendorName}</strong> for <strong>${eventDate}</strong> has been confirmed.</p>
      <p><strong>Booking Reference:</strong> ${bookingNumber}</p>
      <a href="${bookingUrl}" class="button">View Booking Details</a>
      <p>Keep all communication within Event Sphere to maintain a record and stay protected.</p>
      `
    ),
  }),

  reviewReminder: (customerName: string, vendorName: string, reviewUrl: string) => ({
    subject: `How was your experience with ${vendorName}?`,
    html: buildEmailHtml(
      'Share Your Experience',
      `
      <h2>How did it go, ${customerName}?</h2>
      <p>Your event with <strong>${vendorName}</strong> is complete. Share your experience to help other customers make better decisions.</p>
      <p>Your review takes less than 2 minutes and helps build trust in our community.</p>
      <a href="${reviewUrl}" class="button">Write a Review</a>
      `
    ),
  }),

  verificationApproved: (vendorName: string, badgeLevel: string) => ({
    subject: 'Verification approved — You\'re now a verified vendor!',
    html: buildEmailHtml(
      'Verification Approved',
      `
      <h2>Congratulations, ${vendorName}! 🏆</h2>
      <p>Your verification application has been approved. You now have a <strong>${badgeLevel} Verified</strong> badge on your profile.</p>
      <p>Verified vendors receive significantly more customer trust, leading to higher conversion rates.</p>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/vendor/profile" class="button">View Your Profile</a>
      `
    ),
  }),
}
