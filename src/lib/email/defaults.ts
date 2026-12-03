/**
 * Default email templates (editable in Admin → Email). Pure module; used by seed + "reset to default".
 * Placeholders: {{firstName}} {{name}} {{email}} {{phone}} {{service}} {{budget}} {{message}}
 *               {{submittedAt}} {{adminLink}} {{companyName}} {{siteUrl}} {{year}} {{contactEmail}}
 * Values are HTML-escaped automatically in the HTML version.
 */

const shell = (inner: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>{{companyName}}</title>
</head>
<body style="margin:0;padding:0;background:#090B10;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#E8E9EC;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#090B10;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#11161F;border:1px solid #232B37;border-radius:14px;overflow:hidden;">
<tr><td style="padding:28px 32px;border-bottom:1px solid #232B37;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:28px;height:28px;background:#E8E9EC;border-radius:6px;text-align:center;font-weight:700;color:#090B10;font-size:16px;line-height:28px;">F</td>
<td style="padding-left:10px;font-size:17px;letter-spacing:.5px;color:#E8E9EC;font-weight:600;">fezzit<span style="color:#C6A875;">.</span></td>
</tr></table>
</td></tr>
${inner}
<tr><td style="padding:22px 32px;border-top:1px solid #232B37;font-size:12px;line-height:18px;color:#788C9B;">
{{companyName}} · Web development, SEO &amp; automation<br>
<a href="{{siteUrl}}" style="color:#C6A875;text-decoration:none;">{{siteUrl}}</a> · <a href="mailto:{{contactEmail}}" style="color:#C6A875;text-decoration:none;">{{contactEmail}}</a><br>
© {{year}} {{companyName}}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

export const DEFAULT_TEMPLATES = {
  CUSTOMER_CONFIRMATION: {
    name: "Customer confirmation",
    subject: "We've Received Your Project Inquiry",
    html: shell(`<tr><td style="padding:32px;">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#C6A875;">Inquiry received</p>
<h1 style="margin:0 0 18px;font-size:24px;line-height:32px;font-weight:600;color:#E8E9EC;">Thank you, {{firstName}}.</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#C9CDD3;">Thanks for contacting {{companyName}}. This is a quick confirmation that your project inquiry has reached us safely.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;background:#0D1118;border:1px solid #232B37;border-radius:10px;">
<tr><td style="padding:16px 18px;font-size:14px;line-height:22px;color:#C9CDD3;">
<span style="color:#788C9B;">Service requested</span><br><strong style="color:#E8E9EC;">{{service}}</strong><br><br>
<span style="color:#788C9B;">Estimated budget</span><br><strong style="color:#E8E9EC;">{{budget}}</strong>
</td></tr></table>
<p style="margin:0 0 8px;font-size:15px;font-weight:600;color:#E8E9EC;">What happens next</p>
<ol style="margin:0 0 20px;padding-left:20px;font-size:14px;line-height:24px;color:#C9CDD3;">
<li>We review your brief — usually within one business day.</li>
<li>We reply with clarifying questions or a short call invitation.</li>
<li>You receive a clear proposal with scope, timeline and pricing.</li>
</ol>
<p style="margin:0;font-size:14px;line-height:22px;color:#C9CDD3;">If you'd like to add anything, simply reply to this email.</p>
<p style="margin:22px 0 0;font-size:14px;color:#E8E9EC;">— The {{companyName}} team</p>
</td></tr>`),
    text: `Thank you, {{firstName}}.

Thanks for contacting {{companyName}}. Your project inquiry has been received.

Service requested: {{service}}
Estimated budget: {{budget}}

What happens next:
1. We review your brief — usually within one business day.
2. We reply with clarifying questions or a short call invitation.
3. You receive a clear proposal with scope, timeline and pricing.

If you'd like to add anything, simply reply to this email.

— The {{companyName}} team
{{siteUrl}} · {{contactEmail}}`,
  },
  ADMIN_NOTIFICATION: {
    name: "Administrator inquiry notification",
    subject: "New inquiry: {{service}} — {{name}} ({{budget}})",
    html: shell(`<tr><td style="padding:32px;">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#C6A875;">New project inquiry</p>
<h1 style="margin:0 0 20px;font-size:22px;line-height:30px;font-weight:600;color:#E8E9EC;">{{name}} — {{service}}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:22px;color:#C9CDD3;">
<tr><td style="padding:6px 0;width:140px;color:#788C9B;">Name</td><td style="padding:6px 0;color:#E8E9EC;">{{name}}</td></tr>
<tr><td style="padding:6px 0;color:#788C9B;">Email</td><td style="padding:6px 0;"><a href="mailto:{{email}}" style="color:#C6A875;">{{email}}</a></td></tr>
<tr><td style="padding:6px 0;color:#788C9B;">Phone</td><td style="padding:6px 0;color:#E8E9EC;">{{phone}}</td></tr>
<tr><td style="padding:6px 0;color:#788C9B;">Service</td><td style="padding:6px 0;color:#E8E9EC;">{{service}}</td></tr>
<tr><td style="padding:6px 0;color:#788C9B;">Budget</td><td style="padding:6px 0;color:#E8E9EC;">{{budget}}</td></tr>
<tr><td style="padding:6px 0;color:#788C9B;">Submitted</td><td style="padding:6px 0;color:#E8E9EC;">{{submittedAt}}</td></tr>
</table>
<p style="margin:20px 0 6px;font-size:13px;color:#788C9B;">Project description</p>
<div style="padding:14px 16px;background:#0D1118;border:1px solid #232B37;border-radius:10px;font-size:14px;line-height:22px;color:#E8E9EC;white-space:pre-wrap;">{{message}}</div>
<p style="margin:26px 0 0;"><a href="{{adminLink}}" style="display:inline-block;padding:12px 20px;background:#C6A875;color:#090B10;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">Open inquiry in admin</a></p>
</td></tr>`),
    text: `New project inquiry

Name: {{name}}
Email: {{email}}
Phone: {{phone}}
Service: {{service}}
Budget: {{budget}}
Submitted: {{submittedAt}}

Project description:
{{message}}

Open in admin: {{adminLink}}`,
  },
} as const;

export type TemplateKey = keyof typeof DEFAULT_TEMPLATES;
export const TEMPLATE_KEYS = Object.keys(DEFAULT_TEMPLATES) as TemplateKey[];
