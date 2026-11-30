import express from 'express';
import multer from 'multer';
import { forgotPasswordValidator, resetPasswordValidator } from '../validators/authValidators';
import validateErrors from '../middleware/validate';
import {
    forgotPasswordController,
    resetPasswordController,
} from '../controllers/forgot_password';

const router = express.Router();
const upload = multer();

router.post(
    '/',
    upload.none(),
    forgotPasswordValidator,
    validateErrors,
    forgotPasswordController
);

router.post(
    '/reset',
    upload.none(),
    resetPasswordValidator,
    validateErrors,
    resetPasswordController
);

export default router;

