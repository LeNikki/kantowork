const { body } = require('express-validator');

// Keep in sync with JOB_CATEGORIES in frontend_nextjs/lib/jobs.ts.
const JOB_CATEGORIES = [
    'Tech & Development',
    'Creative & Design',
    'Sales & Marketing',
    'Admin & Support',
    'Home Services',
    'Transport & Delivery',
    'Education & Training',
    'Other',
];

const createJobValidator = [
    body('title')
        .isString()
        .trim()
        .isLength({ min: 3, max: 120 })
        .withMessage('Title must be between 3 and 120 characters'),

    body('description')
        .isString()
        .trim()
        .isLength({ min: 10, max: 5000 })
        .withMessage('Description must be between 10 and 5000 characters'),

    body('category')
        .isIn(JOB_CATEGORIES)
        .withMessage('Choose a valid category'),

    body('budget')
        .isString()
        .trim()
        .isLength({ min: 1, max: 80 })
        .withMessage('Budget is required'),

    body('location')
        .isString()
        .trim()
        .isLength({ min: 1, max: 120 })
        .withMessage('Location is required'),

    body('arrangement')
        .isIn(['Remote', 'On-site'])
        .withMessage('Arrangement must be Remote or On-site'),
];

module.exports = { JOB_CATEGORIES, createJobValidator };
