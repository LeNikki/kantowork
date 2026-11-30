import { body, param } from 'express-validator';

export const conversationIdValidator = [
    param('id')
        .isInt({ min: 1 })
        .withMessage('Invalid conversation id')
        .toInt(),
];

export const startConversationValidator = [
    body('jobId')
        .isInt({ min: 1 })
        .withMessage('A valid job id is required')
        .toInt(),
];

export const sendMessageValidator = [
    body('body')
        .isString()
        .trim()
        .isLength({ min: 1, max: 4000 })
        .withMessage('Message must be between 1 and 4000 characters'),
];

