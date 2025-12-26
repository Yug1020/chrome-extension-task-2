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

  // Detect platform based on URL pattern (use robust parsing)
  let platform = detectPlatform(url);

  if (!platform) {
    // If detection fails, return an explicit unsupported result so caller
    // (frontend) can handle the UI and still see the provided URL.
    return {
      platform: 'unsupported',
      data: null,
      error: `Unsupported URL: ${url}. Only LinkedIn and Instagram profiles are supported.`
    };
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
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname || '/';

    // LinkedIn: accept /in/ or /pub/ paths
    if (host.includes('linkedin.com')) {
      if (/^\/(in|pub)\/[A-Za-z0-9\-_%\.]+/i.test(pathname)) return 'linkedin';
    }

    // Instagram: accept a top-level username path (exclude common non-profile paths)
    if (host.includes('instagram.com')) {
      const segments = pathname.split('/').filter(Boolean);
      if (segments.length >= 1) {
        const first = segments[0].toLowerCase();
        const blacklist = new Set(['p', 'reel', 'explore', 'stories', 'tags', 'developer', 'accounts', 'about']);
        if (!blacklist.has(first)) return 'instagram';
      }
    }
  } catch (e) {
    // Fallback: try simple substring checks
    const u = String(url).toLowerCase();
    if (u.includes('linkedin.com/in/') || u.includes('linkedin.com/pub/')) return 'linkedin';
    if (u.includes('instagram.com/')) {
      // avoid common non-profile paths
      if (!u.includes('/p/') && !u.includes('/reel/') && !u.includes('/explore/')) return 'instagram';
    }
  }

  return null;
}

module.exports = {
  dispatchScraper,
  detectPlatform
};

