// Runs after requireAuth, so req.user is already verified. Role checks belong
// here rather than in controllers: a missing gate should fail closed.
const requireRole = (...roles) => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'You do not have access to this action' });
    }

    next();
};

module.exports = requireRole;
