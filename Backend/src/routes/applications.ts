import express from 'express';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import validateErrors from '../middleware/validate';
import { handleApplicationUpload } from '../middleware/applicationUpload';
import {
    applicationIdValidator,
    attachmentIdValidator,
    jobIdParamValidator,
    createApplicationValidator,
    validateApplicationCreate,
    updateStatusValidator,
} from '../validators/applicationValidators';
import {
    createApplicationController,
    listApplicationsForJobController,
    listMyApplicationsController,
    getApplicationController,
    updateApplicationStatusController,
    updateGigStatusController,
    listEmployerBillablesController,
    downloadAttachmentController,
} from '../controllers/applicationController';

const router = express.Router();

router.use(requireAuth);

router.post(
    '/',
    requireRole('freelancer'),
    handleApplicationUpload,
    createApplicationValidator,
    validateApplicationCreate,
    createApplicationController
);

router.get(
    '/',
    requireRole('freelancer'),
    listMyApplicationsController
);

router.get(
    '/billables',
    requireRole('employer'),
    listEmployerBillablesController
);

router.get(
    '/job/:jobId',
    requireRole('employer'),
    jobIdParamValidator,
    validateErrors,
    listApplicationsForJobController
);

router.get(
    '/:id/attachments/:attachmentId',
    applicationIdValidator,
    attachmentIdValidator,
    validateErrors,
    downloadAttachmentController
);

router.get(
    '/:id',
    applicationIdValidator,
    validateErrors,
    getApplicationController
);

router.patch(
    '/:id/status',
    requireRole('employer'),
    applicationIdValidator,
    updateStatusValidator,
    validateErrors,
    updateApplicationStatusController
);

router.patch(
    '/:id/gig-status',
    applicationIdValidator,
    validateErrors,
    updateGigStatusController
);

export default router;

