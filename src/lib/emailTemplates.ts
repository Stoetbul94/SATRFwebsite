import type { EmailMessage } from '@/lib/email';
import { formatClosingTime } from '@/lib/eventDisplay';
import { absoluteUrl } from '@/lib/siteUrl';

export interface EmailEvent {
  id: string;
  title: string;
  /** ISO time. Event dates are saved as midnight UTC of the day itself. */
  date: string | null;
  location: string;
  registrationDeadline: string | null;
}

type Content = Omit<EmailMessage, 'to'>;

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const eventDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const eventFacts = (event: EmailEvent): [string, string][] =>
  (
    [
      ['Event', event.title],
      ['Date', event.date ? eventDay(event.date) : ''],
      ['Place', event.location],
      ['Entries close', event.registrationDeadline ? formatClosingTime(new Date(event.registrationDeadline)) : ''],
    ] as [string, string][]
  ).filter(([, value]) => value);

function layout(input: {
  subject: string;
  heading: string;
  paragraphs: string[];
  facts?: [string, string][];
  after?: string[];
  button?: { label: string; url: string };
  footer: string;
  unsubscribeUrl?: string;
}): Content {
  const { heading, paragraphs, facts = [], after = [], button, footer, unsubscribeUrl } = input;
  const p = (text: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:24px">${escapeHtml(text).replace(/\n/g, '<br>')}</p>`;
  const rows = facts
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#55655c;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td><td style="padding:6px 0;font-weight:bold">${escapeHtml(value)}</td></tr>`
    )
    .join('');
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(input.subject)}</title></head>
<body style="margin:0;padding:0;background:#f1f4f2">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f4f2"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;font-family:Arial,Helvetica,sans-serif;color:#16211b">
<tr><td style="background:#0b3d2e;border-bottom:4px solid #c9973a;border-radius:8px 8px 0 0;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold">South African Target Rifle Federation</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:30px">${escapeHtml(heading)}</h1>
${paragraphs.map(p).join('\n')}
${rows ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;font-size:16px;line-height:22px">${rows}</table>` : ''}
${after.map(p).join('\n')}
${button ? `<a href="${escapeHtml(button.url)}" style="display:inline-block;margin:4px 0 8px;padding:13px 24px;background:#0b3d2e;color:#ffffff;text-decoration:none;border-radius:6px;font-size:16px;font-weight:bold">${escapeHtml(button.label)}</a>` : ''}
</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #dfe5e1;color:#55655c;font-size:13px;line-height:20px">${escapeHtml(footer)}${unsubscribeUrl ? `<br><a href="${escapeHtml(unsubscribeUrl)}" style="color:#55655c">Stop emails about new events</a>` : ''}</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    heading,
    ...paragraphs,
    facts.map(([label, value]) => `${label}: ${value}`).join('\n'),
    ...after,
    button ? `${button.label}: ${button.url}` : '',
    footer + (unsubscribeUrl ? `\nStop emails about new events: ${unsubscribeUrl}` : ''),
  ]
    .filter(Boolean)
    .join('\n\n');

  return { subject: input.subject, html, text };
}

export function membershipApprovedEmail(firstName: string): Content {
  return layout({
    subject: 'Your SATRF account is approved',
    heading: firstName ? `Welcome, ${firstName}` : 'Welcome',
    paragraphs: [
      'Your SATRF website account is approved. You can now log in with the email address and password you chose.',
      'Once you are logged in, you can see your scores and your profile, and get news about events.',
    ],
    button: { label: 'Log in', url: absoluteUrl('/login') },
    footer: 'You get this email because you signed up on the SATRF website.',
  });
}

/** The entry form is public, so nothing the visitor typed is repeated here. */
export function entryReceivedEmail(event: EmailEvent, payment: { method: string | null; eftInstructions: string | null }): Content {
  const after =
    payment.method === 'eft' && payment.eftInstructions
      ? [`How to pay:\n${payment.eftInstructions}`]
      : payment.method === 'payfast'
        ? ['If you have not paid online yet, please contact the organizer.']
        : [];
  return layout({
    subject: `Entry received: ${event.title}`,
    heading: 'We have your entry',
    paragraphs: ['Thank you for entering. Here are the details of the event.'],
    facts: eventFacts(event),
    after,
    button: { label: 'See the event', url: absoluteUrl(`/events/${event.id}`) },
    footer: 'You get this email because this address was used to enter an event. If that was not you, please tell us through the contact page on the website.',
  });
}

export function newEventEmail(event: EmailEvent, firstName: string, unsubscribeUrl: string): Content {
  return {
    ...layout({
      subject: `New event: ${event.title}`,
      heading: 'A new event is on the calendar',
      paragraphs: [`${firstName ? `Hello ${firstName}, a` : 'A'} new SATRF event has been added to the website.`],
      facts: eventFacts(event),
      button: { label: 'See the event and enter', url: absoluteUrl(`/events/${event.id}`) },
      footer: 'You get this email because you are a member on the SATRF website.',
      unsubscribeUrl,
    }),
    headers: {
      'List-Unsubscribe': `<${unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}
