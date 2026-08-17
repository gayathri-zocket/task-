import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { initSlackBot } from './slack/bot.js';
import { ensureSheetStructure } from './sheets/client.js';
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import adminRoutes from './routes/admin.js';
import { startReminderCron } from './cron/reminders.js';

const app = express();
const PORT = process.env.PORT || 4000;

// ── Middleware ──────────────────────────────────────────────────────
app.use(cors({
  origin: [
    process.env.USER_DASHBOARD_URL || 'http://localhost:5173',
    process.env.ADMIN_DASHBOARD_URL || 'http://localhost:5174',
  ],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ──────────────────────────────────────────────────────────
app.use('/auth', authRoutes);
app.use('/tasks', taskRoutes);
app.use('/admin', adminRoutes);

app.get('/health', (_, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── Error handler ───────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ── Boot ────────────────────────────────────────────────────────────
async function boot() {
  try {
    console.log('⚡ Ensuring Google Sheet structure...');
    await ensureSheetStructure();

    console.log('⚡ Starting Slack bot...');
    await initSlackBot();

    console.log('⚡ Starting reminder crons...');
    startReminderCron();

    const server = createServer(app);
    server.listen(PORT, () => {
      console.log(`\n🚀 Design Ops API running on http://localhost:${PORT}`);
      console.log(`   Slack bot listening for events`);
      console.log(`   Reminders: daily cron active\n`);
    });
  } catch (err) {
    console.error('✗ Boot failed:', err);
    process.exit(1);
  }
}

boot();
