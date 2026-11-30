import { Request, Response, NextFunction } from 'express';
import {
    getProfileService,
    saveProfileService,
} from '../services/profileService';

export const getMyProfileController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const profile = await getProfileService(req.user!.id);
        res.json({ profile });
    } catch (err) {
        next(err);
    }
};

export const updateMyProfileController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const profile = await saveProfileService(req.user!.id, req.body);
        res.json({ message: 'Profile saved', profile });
    } catch (err) {
        next(err);
    }
};

