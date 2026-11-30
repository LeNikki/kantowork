import express, { Request, Response, NextFunction } from 'express';
import pool from '../db';

const router = express.Router();

router.get('/health', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await pool.query('SELECT NOW() AS now');
        res.json({
            status: 'ok',
            db: 'connected',
            time: result.rows[0].now,
        });
    } catch (err) {
        next(err);
    }
});

export default router;

