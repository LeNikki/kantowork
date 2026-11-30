import express from 'express';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import validateErrors from '../middleware/validate';
import {
    conversationIdValidator,
    startConversationValidator,
    sendMessageValidator,
} from '../validators/messageValidators';
import {
    listConversationsController,
    startConversationController,
    getConversationController,
    sendMessageController,
    unreadCountController,
} from '../controllers/messageController';

const router = express.Router();

router.use(requireAuth);

router.get('/conversations', listConversationsController);

router.post(
    '/conversations',
    requireRole('freelancer'),
    startConversationValidator,
    validateErrors,
    startConversationController
);

router.get(
    '/conversations/:id',
    conversationIdValidator,
    validateErrors,
    getConversationController
);

router.post(
    '/conversations/:id/messages',
    conversationIdValidator,
    sendMessageValidator,
    validateErrors,
    sendMessageController
);

router.get('/unread-count', unreadCountController);

export default router;

