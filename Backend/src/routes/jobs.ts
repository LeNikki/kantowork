import express from 'express';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import validateErrors from '../middleware/validate';
import { createJobValidator, jobIdValidator, updateJobValidator } from '../validators/jobValidators';
import {
    listJobsController,
    createJobController,
    getJobController,
    updateJobController,
    deleteJobController,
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

router.put(
    '/:id',
    requireAuth,
    requireRole('employer', 'admin'),
    jobIdValidator,
    updateJobValidator,
    validateErrors,
    updateJobController
);

router.delete(
    '/:id',
    requireAuth,
    requireRole('employer', 'admin'),
    jobIdValidator,
    validateErrors,
    deleteJobController
);

export default router;

