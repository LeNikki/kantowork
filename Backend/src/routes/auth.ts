import express from 'express';
import multer from 'multer';
import * as authController from '../controllers/authController';
import { signupValidator } from '../validators/authValidators';
import validateErrors from '../middleware/validate';

const router = express.Router();
const upload = multer();

router.post(
    '/signup',
    upload.none(),
    signupValidator,
    validateErrors,
    authController.signupController
);

router.post(
    '/login',
    upload.none(),
    authController.loginController
);

router.post(
    '/google',
    upload.none(),
    authController.googleLoginController
);

export default router;
