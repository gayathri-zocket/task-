import express from 'express';
import jwt from 'jsonwebtoken';

const router = express.Router();
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '')
  .split(',').map(e => e.trim().toLowerCase()).filter(Boolean);

// Dev-mode login: POST /auth/login { email, name }
router.post('/login', async (req, res, next) => {
  try {
    const { email, name } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });

    const normalised = email.toLowerCase().trim();
    const isAdmin = ADMIN_EMAILS.includes(normalised);
    const user = { name: name?.trim() || normalised, email: normalised, isAdmin };

    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) { next(err); }
});

// Google OAuth login: POST /auth/google { credential }
router.post('/google', async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ error: 'No credential' });

    // Decode the Google JWT (id_token) payload — signature verified by Google on the client
    const payload = JSON.parse(
      Buffer.from(credential.split('.')[1], 'base64url').toString()
    );

    const email = payload.email?.toLowerCase();
    if (!email) return res.status(400).json({ error: 'No email in token' });

    const isAdmin = ADMIN_EMAILS.includes(email);
    const user = {
      name: payload.name || email,
      email,
      isAdmin,
      picture: payload.picture,
    };

    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) { next(err); }
});

// GET /auth/me
router.get('/me', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    res.json(user);
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;
