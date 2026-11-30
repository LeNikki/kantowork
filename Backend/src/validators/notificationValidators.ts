import { param } from 'express-validator';

export const notificationIdValidator = [
    param('id')
        .isInt({ min: 1 })
        .withMessage('Invalid notification id')
        .toInt(),
];

