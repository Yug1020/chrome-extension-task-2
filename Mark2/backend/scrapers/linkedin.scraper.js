/**
 * LinkedIn Profile Scraper
 * Extracts structured data from LinkedIn profile HTML
 */

const cheerio = require('cheerio');

/**
 * Scrapes LinkedIn profile data from HTML
 * @param {string} html - Full HTML content of LinkedIn profile page
 * @returns {Promise<Object>} Extracted profile data
 */
async function scrape(html) {
  const $ = cheerio.load(html);
  const data = {};

  try {
    // Name - Multiple selectors for robustness
    data.name = extractText($, [
      'h1.text-heading-xlarge',
      'h1[data-anonymize="person-name"]',
      '.pv-text-details__left-panel h1',
      'h1.top-card-layout__title'
    ]) || null;

    // Headline / Bio line
    data.headline = extractText($, [
      '.text-body-medium.break-words',
      '.pv-text-details__left-panel .text-body-medium',
      '.top-card-layout__headline',
      '[data-anonymize="headline"]'
    ]) || null;

    // Location
    data.location = extractText($, [
      '.text-body-small.inline.t-black--light.break-words',
      '.pv-text-details__left-panel .text-body-small',
      '.top-card-layout__first-subline',
      '[data-anonymize="location"]'
    ]) || null;

    // About section
    data.about = extractText($, [
      '#about ~ .pvs-list__outer-container .inline-show-more-text',
      '#about-section .pv-shared-text-with-see-more',
      '.pv-about-section .pv-about__summary-text',
      '[data-section="summary"] .pv-about__summary-text'
    ]) || null;

    // Follower count - LinkedIn shows "X followers"
    const followerText = extractText($, [
      '.pv-recent-activity-section-v2__follower-count',
      '.top-card-layout__first-subline .text-body-small',
      '[data-anonymize="follower-count"]'
    ]) || null;
    
    data.followers = extractNumber(followerText) || null;

    // Connection count - "X connections"
    const connectionText = extractText($, [
      '.pv-top-card__connections',
      '.top-card-layout__first-subline',
      '[data-anonymize="connection-count"]'
    ]) || null;
    
    data.connections = extractNumber(connectionText) || null;

    // Profile URL (from meta tags or current page)
    data.profileUrl = $('meta[property="og:url"]').attr('content') || 
                      $('link[rel="canonical"]').attr('href') || 
                      null;

  } catch (error) {
    console.error('Error scraping LinkedIn profile:', error);
    // Return partial data if available
  }

  return data;
}

/**
 * Helper function to extract text using multiple selectors
 * @param {Object} $ - Cheerio instance
 * @param {Array<string>} selectors - Array of CSS selectors to try
 * @returns {string|null} Extracted text or null
 */
function extractText($, selectors) {
  for (const selector of selectors) {
    const element = $(selector).first();
    if (element.length) {
      const text = element.text().trim();
      if (text) {
        return text;
      }
    }
  }
  return null;
}

/**
 * Extracts number from text (e.g., "1,234 followers" -> 1234)
 * @param {string} text - Text containing number
 * @returns {number|null} Extracted number or null
 */
function extractNumber(text) {
  if (!text) return null;
  
  // Remove commas and extract digits
  const match = text.replace(/,/g, '').match(/\d+/);
  if (match) {
    return parseInt(match[0], 10);
  }
  
  return null;
}

module.exports = {
  scrape
};

