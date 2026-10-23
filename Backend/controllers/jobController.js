const {
    listJobsService,
    createJobService,
} = require('../services/jobService');

const listJobsController = async (req, res, next) => {
    try {
        const jobs = await listJobsService({
            search: req.query.q,
            category: req.query.category,
            arrangement: req.query.arrangement,
            status: req.query.status,
            // Admins get the whole board on their dashboard; employers get only
            // their own posts. Other roles simply see nothing for "mine".
            employerId:
                req.query.mine === '1' && req.user.role !== 'admin'
                    ? req.user.id
                    : undefined,
        });

        res.json({ jobs });
    } catch (err) {
        next(err);
    }
};

const createJobController = async (req, res, next) => {
    try {
        const job = await createJobService(req.user.id, req.body);
        res.status(201).json({ message: 'Job posted', job });
    } catch (err) {
        next(err);
    }
};

module.exports = { listJobsController, createJobController };
