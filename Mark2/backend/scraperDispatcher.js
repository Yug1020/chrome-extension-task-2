/**
 * Scraper Dispatcher
 * Routes HTML to the appropriate scraper based on URL pattern
 */

const linkedinScraper = require('./scrapers/linkedin.scraper');
const instagramScraper = require('./scrapers/instagram.scraper');

/**
 * Detects platform from URL and routes to appropriate scraper
 * @param {string} url - The URL of the page
 * @param {string} html - The full HTML content
 * @returns {Promise<Object>} Scraped data with platform info
 */
async function dispatchScraper(url, html) {
  if (!url || !html) {
    throw new Error('URL and HTML are required');
  }

  // Detect platform based on URL pattern
  const platform = detectPlatform(url);

  if (!platform) {
    throw new Error(`Unsupported URL: ${url}. Only LinkedIn and Instagram profiles are supported.`);
  }

  let data;
  try {
    switch (platform) {
      case 'linkedin':
        data = await linkedinScraper.scrape(html);
        break;
      case 'instagram':
        data = await instagramScraper.scrape(html);
        break;
      default:
        throw new Error(`No scraper available for platform: ${platform}`);
    }
  } catch (error) {
    // Re-throw with platform context
    throw new Error(`Scraping failed for ${platform}: ${error.message}`);
  }

  return {
    platform,
    data
  };
}

/**
 * Detects the platform from URL
 * @param {string} url - The URL to analyze
 * @returns {string|null} Platform name or null if unsupported
 */
function detectPlatform(url) {
  const urlLower = url.toLowerCase();

  // LinkedIn profile pattern: linkedin.com/in/username
  if (urlLower.includes('linkedin.com/in/')) {
    return 'linkedin';
  }

  // Instagram profile pattern: instagram.com/username
  if (urlLower.includes('instagram.com/')) {
    // Exclude Instagram's main pages
    const instagramPattern = /instagram\.com\/[^\/]+$/;
    if (instagramPattern.test(urlLower) && !urlLower.includes('/p/') && !urlLower.includes('/reel/')) {
      return 'instagram';
    }
  }

  return null;
}

module.exports = {
  dispatchScraper,
  detectPlatform
};

