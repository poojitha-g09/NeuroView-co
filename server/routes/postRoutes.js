import express from "express";
import * as dotenv from 'dotenv';
import { v2 as cloudinary } from 'cloudinary';

import Post from '../models/post.js'

dotenv.config();

const router = express.Router();

cloudinary.config({
    //!    ########   Configuring the Cloudinary to Upload MEDIA ########
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.API_KEY,
    api_secret: process.env.API_SECRET,
});

router.get("/", async (req, res) => {
    try {
        const { search, model, color } = req.query;
        const query = {};

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: "i" } },
                { prompt: { $regex: search, $options: "i" } },
            ];
        }

        if (model && model !== "All") {
            query.model = model;
        }

        if (color && color !== "All") {
            // Case-insensitive match for color in the array
            query.colors = { $elemMatch: { $regex: color, $options: "i" } };
        }

        const posts = await Post.find(query).sort({ _id: -1 });
        res.status(200).json({ success: true, data: posts });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Fetching posts failed, please try again' });
    }
});

// GET USER POSTS
router.get("/user/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const posts = await Post.find({ user: id }).sort({ _id: -1 });
        res.status(200).json({ success: true, data: posts });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

import verifyToken from '../middleware/auth.js';

// ... (imports)

// Protected Route: Verify Token logic inside or as middleware
// Note: verifyToken middleware adds req.user if valid. To support both guests and users, we can make it optional or strict.
// Given the requirement "Users have their own Profile Page", let's attach user if present.
// For now, let's keep it simple: If header exists, verify it.

router.post("/", verifyToken, async (req, res) => {
    try {
        const { name, prompt, model, parentId, colors } = req.body;
        console.log("Creating Post - Request Body:", { name, prompt, model, parentId });
        console.log("Creating Post - Files:", req.files ? Object.keys(req.files) : "No files");

        const photo = req.files.photoFile;
        const photoURL = await cloudinary.uploader.upload(photo.tempFilePath, { folder: process.env.FOLDER_NAME, resource_type: "auto" });

        const newPost = await Post.create({
            name,
            prompt,
            model,
            photo: photoURL.url,
            user: req.user ? req.user.id : null, // Attached from verifyToken
            parentId: parentId || null,
            colors: colors ? JSON.parse(colors) : [] // FormData sends arrays as strings
        });

        return res.status(200).json({ success: true, data: newPost });

    } catch (error) {
        console.log("Error in /post", error)
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
})

// DELETE Post (Protected)
router.delete("/:id", verifyToken, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ success: false, message: "Post not found" });
        }

        // Verify Ownership
        if (!req.user || post.user.toString() !== req.user.id) {
            return res.status(403).json({ success: false, message: "Unauthorized action" });
        }

        // Optional: Delete from Cloudinary too if desired, but for now just DB
        await post.deleteOne();

        res.status(200).json({ success: true, message: "Post deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET Post Lineage (Remix Tree)
router.get("/:id/lineage", async (req, res) => {
    try {
        const currentPost = await Post.findById(req.params.id);
        if (!currentPost) {
            return res.status(404).json({ success: false, message: "Post not found" });
        }

        // Get Parent (if exists)
        let parent = null;
        if (currentPost.parentId) {
            parent = await Post.findById(currentPost.parentId);
        }

        // Get Children (immediate remixes)
        const children = await Post.find({ parentId: req.params.id });

        res.status(200).json({
            success: true,
            data: {
                parent,
                current: currentPost,
                children
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

export default router;