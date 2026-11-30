import { body } from 'express-validator';

export const signupValidator = [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Must be a valid email address'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('userRole').isIn(['employer', 'freelancer']).withMessage('Role must be employer or freelancer'),
];

export const forgotPasswordValidator = [
    body('email').isEmail().withMessage('Must be a valid email address'),
];

export const resetPasswordValidator = [
    body('token').isLength({ min: 32 }).withMessage('Reset token is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters').trim(),
];

