const express = require('express');
const router = express.Router();
const { VideoModel } = require('../db');

// GET /api/videos
router.get('/', async (req, res) => {
  try {
    const videos = await VideoModel.find({}).sort({ createdAt: -1 }).lean();
    res.json(videos);
  } catch (err) {
    console.error('Error fetching videos:', err);
    res.status(500).json({ error: 'Failed to fetch videos.' });
  }
});

// POST /api/videos
router.post('/', async (req, res) => {
  try {
    const { title, description, videoUrl } = req.body;
    if (!title || !videoUrl) {
      return res.status(400).json({ error: 'Title and Video URL are required.' });
    }
    const video = await VideoModel.create({
      id: 'vid_' + Date.now(),
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      videoUrl: String(videoUrl).trim(),
      isActive: true,
      createdAt: new Date().toISOString()
    });
    res.status(201).json(video);
  } catch (err) {
    console.error('Error creating video:', err);
    res.status(500).json({ error: 'Failed to save video.' });
  }
});

// DELETE /api/videos/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await VideoModel.findOneAndDelete({ id });
    if (!deleted) {
      return res.status(404).json({ error: 'Video not found.' });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting video:', err);
    res.status(500).json({ error: 'Failed to delete video.' });
  }
});

module.exports = router;
