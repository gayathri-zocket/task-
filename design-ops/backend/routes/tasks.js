import express from 'express';
import { v4 as uuid } from 'uuid';
import { format } from 'date-fns';
import { requireAuth } from '../middleware/auth.js';
import { getFilteredTasks, createTask, updateTask, deleteTask } from '../sheets/client.js';

const router = express.Router();
router.use(requireAuth);

// GET /tasks — returns ALL tasks; optional ?assignee_email=x&status=x&days=7
router.get('/', async (req, res, next) => {
  try {
    const { days, status, assignee_email } = req.query;

    // Build date range from ?days if provided
    let start_date, end_date;
    if (days) {
      const d = new Date();
      d.setDate(d.getDate() - Number(days));
      start_date = d.toISOString().slice(0, 10);
      end_date   = new Date().toISOString().slice(0, 10);
    }

    const tasks = await getFilteredTasks({
      assignee_email: assignee_email || undefined,
      status:         status         || undefined,
      start_date,
      end_date,
    });
    res.json({ tasks });
  } catch (err) { next(err); }
});

// POST /tasks
router.post('/', async (req, res, next) => {
  try {
    const { brand, client, task_type, task_description, qty, notes } = req.body;
    const task = await createTask({
      id:               uuid(),
      date:             format(new Date(), 'yyyy-MM-dd'),
      brand:            brand || '',
      client:           client || '',
      task_type:        task_type || '',
      task_description: task_description || '',
      qty:              qty || '',
      notes:            notes || '',
      assignee_name:    req.user.name,
      assignee_email:   req.user.email,
      status:           'pending',
      source:           'manual',
    });
    res.status(201).json({ task });
  } catch (err) { next(err); }
});

// PATCH /tasks/:id
router.patch('/:id', async (req, res, next) => {
  try {
    const task = await updateTask(req.params.id, req.body);
    res.json({ task });
  } catch (err) { next(err); }
});

// DELETE /tasks/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await deleteTask(req.params.id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
