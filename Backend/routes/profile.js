const express = require('express');
const router = express.Router();

const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const validateErrors = require('../middleware/validate');
const { updateProfileValidator } = require('../validators/profileValidators');
const {
    getMyProfileController,
    updateMyProfileController,
} = require('../controllers/profileController');

// Reading is safe for any signed-in role (an employer gets the empty shape),
// but only freelancers can write a freelancer profile.
router.get('/me', requireAuth, getMyProfileController);
router.put(
    '/me',
    requireAuth,
    requireRole('freelancer'),
    updateProfileValidator,
    validateErrors,
    updateMyProfileController
);

module.exports = router;
