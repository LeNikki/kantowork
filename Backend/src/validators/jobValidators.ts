import { body, param } from 'express-validator';

export const JOB_CATEGORIES = [
    'Tech & Development',
    'Creative & Design',
    'Sales & Marketing',
    'Admin & Support',
    'Home Services',
    'Transport & Delivery',
    'Education & Training',
    'Other',
];

export const createJobValidator = [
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

export const jobIdValidator = [
    param('id')
        .isInt({ min: 1 })
        .withMessage('Invalid job id')
        .toInt(),
];

export const updateJobValidator = [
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

    body('status')
        .optional()
        .isIn(['active', 'hiring', 'ongoing', 'closed'])
        .withMessage('Status must be active, hiring, ongoing, or closed'),
];

