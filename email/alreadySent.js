import { ImapFlow } from 'imapflow'

const DAY_MS = 24 * 60 * 60 * 1000

function gmailClient() {
  return new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: { user: process.env.GMAIL_USER, pass: (process.env.GMAIL_APP_PASSWORD ?? '').replace(/\s+/g, '') },
    logger: false,
    connectionTimeout: 6000,
    greetingTimeout: 6000,
    socketTimeout: 6000,
  })
}

// Looks in Gmail's Sent folder (read-only) for the same subject to the same person in the last day,
// so a repeated cron call does not send the birthday email twice.
// If the check itself fails it answers false: a duplicate is better than no birthday email.
export async function alreadySent({ to, subject, now = new Date(), client = gmailClient() }) {
  // Connection drops are also emitted as events, which would crash the function if unhandled.
  client.on('error', () => {})
  try {
    await client.connect()
    const sent = (await client.list()).find((box) => box.specialUse === '\\Sent')
    if (!sent) return false
    await client.mailboxOpen(sent.path, { readOnly: true })

    const since = new Date(now.getTime() - DAY_MS)
    const ids = await client.search({ to, since }, { uid: true })
    if (!ids || !ids.length) return false
    for (const message of await client.fetchAll(ids, { envelope: true }, { uid: true })) {
      if (message.envelope?.subject === subject) return true
    }
    return false
  } catch (error) {
    console.warn('Gagal memeriksa folder Terkirim:', error.message)
    return false
  } finally {
    client.close()
  }
}
