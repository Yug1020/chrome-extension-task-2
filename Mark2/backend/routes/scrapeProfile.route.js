const express = require('express');
const router = express.Router();
const { dispatchScraper } = require('../scraperDispatcher');

/**
 * POST /scrape-profile
 * Receives URL and HTML, routes to appropriate scraper
 */
router.post('/scrape-profile', async (req, res, next) => {
  try {
    const { url, html } = req.body;

    // Validate input
    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        error: 'URL is required and must be a string',
        platform: null,
        data: null
      });
    }

    if (!html || typeof html !== 'string') {
      return res.status(400).json({
        error: 'HTML is required and must be a string',
        platform: null,
        data: null
      });
    }

    // Dispatch to appropriate scraper
    const result = await dispatchScraper(url, html);

    // Return successful response
    res.json({
      success: true,
      platform: result.platform,
      data: result.data,
      url: url
    });

  } catch (error) {
    // Pass error to error handling middleware
    error.status = error.status || 500;
    next(error);
  }
});

module.exports = router;
