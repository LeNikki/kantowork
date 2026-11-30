import express from 'express';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import validateErrors from '../middleware/validate';
import { updateProfileValidator } from '../validators/profileValidators';
import {
    getMyProfileController,
    updateMyProfileController,
} from '../controllers/profileController';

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

export default router;

