import express from 'express';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import validateErrors from '../middleware/validate';
import { createJobValidator, jobIdValidator } from '../validators/jobValidators';
import {
    listJobsController,
    createJobController,
    getJobController,
} from '../controllers/jobController';

const router = express.Router();

router.get('/', requireAuth, listJobsController);
router.get('/:id', requireAuth, jobIdValidator, validateErrors, getJobController);
router.post(
    '/',
    requireAuth,
    requireRole('employer', 'admin'),
    createJobValidator,
    validateErrors,
    createJobController
);

export default router;

