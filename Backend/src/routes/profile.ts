import express from 'express';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import validateErrors from '../middleware/validate';
import { updateProfileValidator } from '../validators/profileValidators';
import {
    getMyProfileController,
    updateMyProfileController,
} from '../controllers/profileController';
import pool from '../db';

const router = express.Router();

router.get('/me', requireAuth, getMyProfileController);
router.put(
    '/me',
    requireAuth,
    requireRole('freelancer'),
    updateProfileValidator,
    validateErrors,
    updateMyProfileController
);

router.put('/gcash', requireAuth, requireRole('freelancer'), async (req, res, next) => {
    try {
        const gcashNumber = String(req.body?.gcashNumber ?? '').trim().slice(0, 32);
        await pool.query(
            `INSERT INTO kantowork.freelancer_profiles (user_id, gcash_number)
             VALUES ($1, $2)
             ON CONFLICT (user_id) DO UPDATE SET gcash_number = EXCLUDED.gcash_number, updated_at = NOW()`,
            [req.user!.id, gcashNumber]
        );
        res.json({ gcashNumber });
    } catch (err) {
        next(err);
    }
});

router.get('/gcash/me', requireAuth, requireRole('freelancer'), async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT gcash_number FROM kantowork.freelancer_profiles WHERE user_id = $1`,
            [req.user!.id]
        );
        res.json({ gcashNumber: result.rows[0]?.gcash_number ?? '' });
    } catch (err) {
        next(err);
    }
});

export default router;

