const express = require('express');
const router = express.Router();

const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const validateErrors = require('../middleware/validate');
const { createJobValidator } = require('../validators/jobValidators');
const {
    listJobsController,
    createJobController,
} = require('../controllers/jobController');

// Both roles browse jobs; only employers create them.
router.get('/', requireAuth, listJobsController);
router.post(
    '/',
    requireAuth,
    requireRole('employer', 'admin'),
    createJobValidator,
    validateErrors,
    createJobController
);

module.exports = router;
