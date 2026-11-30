import express from 'express';
import requireAuth from '../middleware/requireAuth';
import validateErrors from '../middleware/validate';
import { notificationIdValidator } from '../validators/notificationValidators';
import {
    listNotificationsController,
    unreadCountController,
    markReadController,
    markAllReadController,
} from '../controllers/notificationController';

const router = express.Router();

router.use(requireAuth);

router.get('/', listNotificationsController);
router.get('/unread-count', unreadCountController);
router.post('/read-all', markAllReadController);
router.patch('/:id/read', notificationIdValidator, validateErrors, markReadController);

export default router;

