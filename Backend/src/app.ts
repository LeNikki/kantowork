import createError from 'http-errors';
import express, { Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import cors from 'cors';
import path from 'path';
import indexRouter from './routes/index';
import usersRouter from './routes/users';
import healthRouter from './routes/health';
import authRouter from './routes/auth';
import forgotPasswordRouter from './routes/forgot_password';
import profileRouter from './routes/profile';
import jobsRouter from './routes/jobs';
import messagesRouter from './routes/messages';
import applicationsRouter from './routes/applications';
import notificationsRouter from './routes/notifications';

const app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, '..', 'public')));
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5173',
    process.env.FRONTEND_URL,
].filter((origin): origin is string => Boolean(origin));

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);

app.use('/', indexRouter);
app.use('/api', healthRouter);
app.use('/forgotpassword', forgotPasswordRouter);
app.use('/auth', authRouter);
app.use('/profile', profileRouter);
app.use('/jobs', jobsRouter);
app.use('/messages', messagesRouter);
app.use('/applications', applicationsRouter);
app.use('/notifications', notificationsRouter);
app.use('/users', usersRouter);

// catch 404 and forward to error handler
app.use((req: Request, res: Response, next: NextFunction) => {
    next(createError(404));
});

// error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    const status = err.status || 500;
    res.status(status).json({
        error: err.message || 'Internal Server Error',
        stack: req.app.get('env') === 'development' ? err.stack : undefined,
    });
});

export default app;

