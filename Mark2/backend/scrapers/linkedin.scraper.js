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
    // Name - try several robust strategies
    data.name = (function() {
      // 1) Prefer an H1 (most LinkedIn profiles use h1 for the name)
      const h1 = $('h1').first();
      if (h1.length) {
        const t = h1.text().trim();
        if (t) return t;
      }

      // 2) Common LinkedIn classes/selectors
      const name = extractText($, [
        '.text-heading-xlarge',
        'h1[data-anonymize="person-name"]',
        '.pv-text-details__left-panel h1',
        '.top-card-layout__title',
        '.profile-top-card__title'
      ]);
      if (name) return name;

      // 3) Any element with role=heading and reasonably short text
      const heading = $('[role="heading"]').filter((i, el) => $(el).text().trim().length < 100).first();
      if (heading.length) return heading.text().trim();

      return null;
    })();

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

    // About section - try common selectors then heading-based fallback
    data.about = extractText($, [
      '.text-body-small.inline.t-black--light.break-words',
      '.pv-text-details__left-panel .text-body-small',
      '.top-card-layout__first-subline',
      '[data-anonymize="location"]'
    ]) || null;

    // Follower count - try selectors then text search
    let followerText = extractText($, [
      'a[href*="/in/"]',
      'h1',
      'a[href*="/feed/followers/"] strong',
      'a[aria-label]',
      'button[aria-label*="Like"]',
      'button[data-control-name="comment"]',
      'a[href*="about-this-profile"]'

    ]);
    if (!followerText) followerText = findTextContaining($, 'follower');
    data.followers = extractNumber(followerText) || null;

    // Connection count - try selectors then text search
    let connectionText = extractText($, [
      '.pv-top-card__connections',
      '.top-card-layout__first-subline',
      '[data-anonymize="connection-count"]',
      '.t-bold'
    ]);
    if (!connectionText) connectionText = findTextContaining($, 'connection');
    data.connections = extractNumber(connectionText) || null;

    // Profile URL (from meta tags or current page). If meta/canonical
    // are missing, search page anchors for a visible LinkedIn profile URL
    let profileUrl = $('meta[property="og:url"]').attr('content') ||
                     $('link[rel="canonical"]').attr('href') ||
                     null;

    if (!profileUrl) {
      // Look for any anchor that contains a public profile path (/in/ or /pub/)
      const hrefs = $('a[href]').map((i, el) => $(el).attr('href')).get();
      for (const href of hrefs) {
        if (!href) continue;

        // Matches full or partial LinkedIn profile paths
        const inMatch = href.match(/(https?:\/\/[^\s"']*linkedin\.com\/(in|pub)\/[^\s"']+)/i);
        const relMatch = href.match(/^\/(in|pub)\/[^\s"']+/i);

        if (inMatch) {
          profileUrl = inMatch[1];
          break;
        }

        if (relMatch) {
          // Normalize relative path to absolute LinkedIn URL
          profileUrl = 'https://www.linkedin.com' + relMatch[0];
          break;
        }
      }
    }

    data.profileUrl = profileUrl || null;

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
    if (!selector) continue;

    // If selector is a bare class name (no punctuation), prepend '.'
    const sel = (/^[a-zA-Z0-9_-]+$/.test(selector)) ? `.${selector}` : selector;

    try {
      const element = $(sel).first();
      if (element.length) {
        const text = element.text().trim();
        if (text) return text;
      }
    } catch (e) {
      // Invalid selector -- skip
      continue;
    }
  }

  return null;
}

/**
 * Find section text based on heading labels like "About" or "Summary".
 * @param {Object} $ - Cheerio instance
 * @param {Array<string>} headings - Heading labels to look for
 * @returns {string|null}
 */
function findSectionText($, headings) {
  for (const h of headings) {
    if (!h) continue;
    const heading = $(`*:contains("${h}")`).filter(function() {
      const txt = $(this).text().trim().toLowerCase();
      return txt === h.toLowerCase() || txt.startsWith(h.toLowerCase());
    }).first();

    if (heading && heading.length) {
      // Prefer next sibling, then parent-next, then first paragraph inside the same section
      const next = heading.next();
      if (next && next.length) {
        const t = next.text().trim();
        if (t) return t;
      }

      const parentNext = heading.parent().next();
      if (parentNext && parentNext.length) {
        const t2 = parentNext.text().trim();
        if (t2) return t2;
      }

      const sectionPara = heading.closest('section').find('p').first();
      if (sectionPara && sectionPara.length) {
        const t3 = sectionPara.text().trim();
        if (t3) return t3;
      }
    }
  }

  return null;
}

/**
 * Find any element text that contains a given keyword (case-insensitive)
 * @param {Object} $ - Cheerio instance
 * @param {string} keyword
 * @returns {string|null}
 */
function findTextContaining($, keyword) {
  if (!keyword) return null;
  const el = $(`*:contains("${keyword}")`).filter(function() {
    return $(this).text().toLowerCase().includes(keyword.toLowerCase());
  }).first();
  if (el && el.length) return el.text().trim();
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

