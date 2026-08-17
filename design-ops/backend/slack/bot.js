import { App } from '@slack/bolt';
import { v4 as uuid } from 'uuid';
import { format } from 'date-fns';
import { createTask, getMembers } from '../sheets/client.js';

let slackApp = null;

// Parse a Slack message: "Brand: Acme | Client: XYZ | Type: Banner | Task: Make ads | Qty: 3"
function parseMessage(text) {
  const field = (key) => {
    const re = new RegExp(`${key}\\s*:\\s*([^|\\n]+)`, 'i');
    return text.match(re)?.[1]?.trim() || '';
  };
  return {
    brand:            field('brand'),
    client:           field('client'),
    task_type:        field('type'),
    task_description: field('task'),
    qty:              field('qty') || field('quantity'),
  };
}

async function resolveAssignee(client, userId) {
  try {
    const info = await client.users.info({ user: userId });
    const email = info.user?.profile?.email || '';
    const name  = info.user?.real_name || info.user?.name || '';
    return { email, name };
  } catch {
    return { email: '', name: '' };
  }
}

export async function initSlackBot() {
  const token   = process.env.SLACK_BOT_TOKEN;
  const appToken = process.env.SLACK_APP_TOKEN;
  const signingSecret = process.env.SLACK_SIGNING_SECRET;

  // Skip if placeholders
  if (!token || token.startsWith('xoxb-placeholder') || !appToken || appToken.startsWith('xapp-placeholder')) {
    console.log('   [Slack] Skipping — placeholder tokens detected');
    return;
  }

  slackApp = new App({
    token,
    appToken,
    signingSecret,
    socketMode: true,
  });

  // Listen for @mentions
  slackApp.event('app_mention', async ({ event, client, say }) => {
    try {
      const { brand, client: clientName, task_type, task_description, qty } = parseMessage(event.text);
      if (!task_description) {
        await say({ thread_ts: event.ts, text: '⚠️ Could not parse task. Format: `Brand: X | Client: Y | Type: Z | Task: description | Qty: N`' });
        return;
      }

      const { email, name } = await resolveAssignee(client, event.user);
      await createTask({
        id:               uuid(),
        date:             format(new Date(), 'yyyy-MM-dd'),
        brand, client:    clientName, task_type, task_description, qty,
        assignee_email:   email,
        assignee_name:    name,
        status:           'pending',
        source:           'slack',
      });

      await say({ thread_ts: event.ts, text: `✅ Task logged!\n*${task_description}*\nBrand: ${brand} | Client: ${clientName} | Qty: ${qty}` });
    } catch (err) {
      console.error('[Slack] Error handling mention:', err.message);
    }
  });

  await slackApp.start();
  console.log('   [Slack] Socket mode connected');
}

export function getSlackApp() { return slackApp; }
