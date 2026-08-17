import cron from 'node-cron';
import { getMembers, getAllTasks } from '../sheets/client.js';
import { getSlackApp } from '../slack/bot.js';

async function dmUser(email, text) {
  const app = getSlackApp();
  if (!app) return;
  try {
    const res = await app.client.users.lookupByEmail({ email });
    const userId = res.user?.id;
    if (!userId) return;
    const dm = await app.client.conversations.open({ users: userId });
    await app.client.chat.postMessage({ channel: dm.channel.id, text });
  } catch (err) {
    console.error(`[Cron] Could not DM ${email}:`, err.message);
  }
}

async function sendStaleReminders() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const tasks = await getAllTasks();
    const members = await getMembers();

    // Group active tasks by member, find those not updated today
    const memberMap = {};
    for (const t of tasks) {
      if (['completed', 'on_hold'].includes(t.status)) continue;
      if (!memberMap[t.assignee_email]) memberMap[t.assignee_email] = [];
      memberMap[t.assignee_email].push(t);
    }

    for (const [email, memberTasks] of Object.entries(memberMap)) {
      const stale = memberTasks.filter(t => (t.updated_at || t.date)?.slice(0, 10) !== today);
      if (stale.length > 0) {
        await dmUser(email, `👋 Hey! You have ${stale.length} task(s) that haven't been updated today. Please update your status on the Design Ops dashboard.`);
      }
    }
  } catch (err) {
    console.error('[Cron] staleReminders error:', err.message);
  }
}

async function sendApprovalReminders() {
  try {
    const tasks = await getAllTasks();
    const approvalTasks = tasks.filter(t => t.status === 'approval');

    const byMember = {};
    for (const t of approvalTasks) {
      if (!byMember[t.assignee_email]) byMember[t.assignee_email] = [];
      byMember[t.assignee_email].push(t);
    }

    for (const [email, memberTasks] of Object.entries(byMember)) {
      await dmUser(email, `⏳ You have ${memberTasks.length} task(s) pending approval. Please follow up with your client/reviewer.`);
    }
  } catch (err) {
    console.error('[Cron] approvalReminders error:', err.message);
  }
}

export function startReminderCron() {
  // 5:30 PM IST (12:00 UTC) Mon–Fri
  cron.schedule('0 12 * * 1-5', sendStaleReminders, { timezone: 'Asia/Kolkata' });

  // 10:00 AM IST (04:30 UTC) Mon–Fri
  cron.schedule('30 4 * * 1-5', sendApprovalReminders, { timezone: 'Asia/Kolkata' });

  console.log('   [Cron] Reminder crons registered');
}
