const {
    getProfileService,
    saveProfileService,
} = require('../services/profileService');

const getMyProfileController = async (req, res, next) => {
    try {
        const profile = await getProfileService(req.user.id);
        res.json({ profile });
    } catch (err) {
        next(err);
    }
};

const updateMyProfileController = async (req, res, next) => {
    try {
        const profile = await saveProfileService(req.user.id, req.body);
        res.json({ message: 'Profile saved', profile });
    } catch (err) {
        next(err);
    }
};

module.exports = { getMyProfileController, updateMyProfileController };
