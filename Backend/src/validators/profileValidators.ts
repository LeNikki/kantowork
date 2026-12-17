import { body } from 'express-validator';

export const AVAILABILITY_OPTIONS = [
    'Full-time',
    'Part-time',
    'Contract',
    'Open to offers',
];

export const updateProfileValidator = [
    body('headline')
        .optional({ values: 'falsy' })
        .isString()
        .trim()
        .isLength({ max: 120 })
        .withMessage('Headline must be 120 characters or fewer'),

    body('bio')
        .optional({ values: 'falsy' })
        .isString()
        .trim()
        .isLength({ max: 2000 })
        .withMessage('Bio must be 2000 characters or fewer'),

    body('skills')
        .optional({ values: 'null' })
        .isArray({ max: 20 })
        .withMessage('Add at most 20 skills'),

    body('skills.*')
        .optional()
        .isString()
        .trim()
        .isLength({ min: 1, max: 40 })
        .withMessage('Each skill must be between 1 and 40 characters'),

    body('hourlyRate')
        .optional({ values: 'falsy' })
        .isString()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Rate must be 50 characters or fewer'),

    body('location')
        .optional({ values: 'falsy' })
        .isString()
        .trim()
        .isLength({ max: 120 })
        .withMessage('Location must be 120 characters or fewer'),

    body('availability')
        .optional({ values: 'falsy' })
        .isIn(AVAILABILITY_OPTIONS)
        .withMessage('Choose a valid availability'),

    body('experienceYears')
        .optional({ values: 'null' })
        .isInt({ min: 0, max: 60 })
        .withMessage('Experience must be between 0 and 60 years')
        .toInt(),

    body('portfolioUrl')
        .optional({ values: 'falsy' })
        .isString()
        .trim()
        .isURL({ require_protocol: true })
        .withMessage('Portfolio link must be a full URL, e.g. https://...')
        .isLength({ max: 255 })
        .withMessage('Portfolio link is too long'),

    body('gcashNumber')
        .optional({ values: 'falsy' })
        .isString()
        .trim()
        .isLength({ max: 32 })
        .withMessage('GCash number is too long'),
];

