import express from 'express';
import User from '../models/user.js';
import verifyToken from '../middleware/auth.js';

const router = express.Router();

// UPDATE PROFILE
router.put('/update', verifyToken, async (req, res) => {
    try {
        const { username, bio, avatar, social } = req.body;
        const userId = req.user.id;

        // Check if username is taken (if changed)
        if (username) {
            const existingUser = await User.findOne({ username });
            if (existingUser && existingUser._id.toString() !== userId) {
                return res.status(400).json({ success: false, message: 'Username is already taken' });
            }
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            {
                ...(username && { username }),
                ...(bio && { bio }),
                ...(avatar && { avatar }),
                ...(social && { social })
            },
            { new: true }
        );

        res.status(200).json({ success: true, user: updatedUser });
    } catch (error) {
        console.error('Update Profile Error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

// FOLLOW / UNFOLLOW USER
router.put('/follow/:id', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id; // Me
        const targetId = req.params.id; // User to follow

        if (userId === targetId) return res.status(400).json({ success: false, message: "You cannot follow yourself" });

        const currentUser = await User.findById(userId);
        const targetUser = await User.findById(targetId);

        if (!targetUser) return res.status(404).json({ success: false, message: "User not found" });

        const isFollowing = currentUser.following.includes(targetId);

        if (isFollowing) {
            // Unfollow
            await currentUser.updateOne({ $pull: { following: targetId } });
            await targetUser.updateOne({ $pull: { followers: userId } });
            res.status(200).json({ success: true, message: "Unfollowed" });
        } else {
            // Follow
            await currentUser.updateOne({ $push: { following: targetId } });
            await targetUser.updateOne({ $push: { followers: userId } });
            res.status(200).json({ success: true, message: "Followed" });
        }
    } catch (error) {
        console.error('Follow Error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

// SEARCH USERS
router.get('/search', async (req, res) => {
    try {
        const { query } = req.query;
        if (!query) return res.status(400).json({ success: false, message: 'Query is required' });

        const users = await User.find({
            username: { $regex: query, $options: 'i' }
        }).select('username avatar _id');

        res.status(200).json({ success: true, users });
    } catch (error) {
        console.error('Search User Error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

// GET USER PROFILE
router.get('/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password -googleId -email'); // Exclude sensitive info
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.status(200).json({ success: true, user });
    } catch (error) {
        console.error('Fetch User Error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

export default router;
