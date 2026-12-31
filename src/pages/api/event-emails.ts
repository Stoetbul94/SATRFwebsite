import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

const page = (title: string, body: string) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#f1f4f2;font-family:Arial,Helvetica,sans-serif;color:#16211b"><main style="max-width:480px;margin:48px auto;padding:28px;background:#fff;border-radius:8px">
<h1 style="margin-top:0;font-size:24px">${title}</h1>${body}<p><a href="/" style="color:#0b3d2e">Go to the SATRF website</a></p></main></body></html>`;

const button = (label: string, value: string) =>
  `<form method="post"><button name="emails" value="${value}" style="padding:13px 24px;border:0;border-radius:6px;background:#0b3d2e;color:#fff;font-size:16px;font-weight:bold;cursor:pointer">${label}</button></form>`;

/**
 * The page behind "Stop emails about new events". Opening it changes nothing, because
 * mail programs open links by themselves. Only the button, or the unsubscribe button of
 * the mail program (a POST without a value), changes the choice.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).send(page('Not possible', ''));

  const { member, code } = req.query;
  const invalid = () =>
    res.status(400).send(page('This link does not work', '<p>Please use the link in the newest email from us.</p>'));
  if (typeof member !== 'string' || typeof code !== 'string' || !/^[\w-]+$/.test(member) || code.length < 40) {
    return invalid();
  }

  try {
    const ref = getAdminDb().collection('users').doc(member);
    const saved = (await ref.get()).data();
    if (!saved || saved.emailCode !== code) return invalid();

    if (req.method === 'POST') {
      const wanted = req.body?.emails === 'on';
      await ref.update({ eventEmails: wanted });
      return res
        .status(200)
        .send(
          wanted
            ? page('You will get emails about new events', '')
            : page('You will not get emails about new events', `<p>Did you change your mind?</p>${button('Send them again', 'on')}`)
        );
    }
    return res
      .status(200)
      .send(
        saved.eventEmails === false
          ? page('Emails about new events are off', button('Turn them on', 'on'))
          : page('Stop emails about new events?', `<p>You will still get emails about your own entries.</p>${button('Stop these emails', 'off')}`)
      );
  } catch (error) {
    console.error('Changing the email choice failed:', error);
    return res.status(500).send(page('Something went wrong', '<p>Please try again later.</p>'));
  }
}
