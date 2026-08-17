import express from 'express';
import { v4 as uuid } from 'uuid';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import {
  getFilteredTasks, updateTask, deleteTask,
  getAllTasks, getMembers, createMember, deleteMember,
  computeAnalytics,
} from '../sheets/client.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

// GET /admin/analytics
router.get('/analytics', async (req, res, next) => {
  try {
    const tasks = await getFilteredTasks(req.query);
    res.json(computeAnalytics(tasks));
  } catch (err) { next(err); }
});

// GET /admin/tasks
router.get('/tasks', async (req, res, next) => {
  try {
    const tasks = await getFilteredTasks(req.query);
    res.json({ tasks });
  } catch (err) { next(err); }
});

// PATCH /admin/tasks/:id
router.patch('/tasks/:id', async (req, res, next) => {
  try {
    const task = await updateTask(req.params.id, req.body);
    res.json({ task });
  } catch (err) { next(err); }
});

// DELETE /admin/tasks/:id
router.delete('/tasks/:id', async (req, res, next) => {
  try {
    await deleteTask(req.params.id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// GET /admin/brands
router.get('/brands', async (req, res, next) => {
  try {
    const tasks = await getAllTasks();
    const brands = [...new Set(tasks.map(t => t.brand).filter(Boolean))].sort();
    res.json({ brands });
  } catch (err) { next(err); }
});

// GET /admin/members
router.get('/members', async (req, res, next) => {
  try {
    const members = await getMembers();
    res.json({ members });
  } catch (err) { next(err); }
});

// POST /admin/members
router.post('/members', async (req, res, next) => {
  try {
    const { name, email, role } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'name and email required' });
    const member = await createMember({ id: uuid(), name, email, role: role || 'member' });
    res.status(201).json({ member });
  } catch (err) { next(err); }
});

// DELETE /admin/members/:id
router.delete('/members/:id', async (req, res, next) => {
  try {
    await deleteMember(req.params.id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
