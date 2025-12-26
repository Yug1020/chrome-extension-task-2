/**
 * Instagram Profile Scraper
 * Extracts structured data from Instagram profile HTML
 */

const cheerio = require('cheerio');

/**
 * Scrapes Instagram profile data from HTML
 * @param {string} html - Full HTML content of Instagram profile page
 * @returns {Promise<Object>} Extracted profile data
 */
async function scrape(html) {
  const $ = cheerio.load(html);
  const data = {};

  try {
    // Username - from meta tags or page structure
    data.username = extractText($, [
      'meta[property="og:title"]',
      'h1',
      'h2',
      '.x1heor9g'
    ]) || null;

    // Display name
    data.displayName = extractText($, [
      // 'meta[property="og:title"]',
      // 'h1',
      // 'h2',
      // '.x1heor9g'
      'header span',
      'header div span',
      'div[dir="auto"] span',
      'span[dir="auto"]',
      'window.location.pathname.split('/')[1]',
    ]) || null;

    // Bio
    data.bio = extractText($, [
      'header section:nth-of-type(2) div[style*="width: 100%"]',
      'header section:nth-of-type(2) div[style*="width"]',
      'header section div[style*="width"]',
      'section[class*="x172qv10"] div[style*="width"]',
      'header div[dir="auto"]',


    ]) || null;

    // Extract structured data sources
    const jsonLd = extractJSONLD($);
    const sharedData = extractSharedData($);
    const nextData = extractNextData($);

    // Try structured sources in order: sharedData, nextData, jsonLd
    const tryStructuredCounts = (obj) => {
      if (!obj || typeof obj !== 'object') return {};
      const result = {};
      const node = findObjectWithKeys(obj, ['edge_followed_by', 'edge_owner_to_timeline_media']) || findObjectWithKeys(obj, ['graphql', 'user']) || obj;
      if (node) {
        if (node.edge_followed_by && node.edge_followed_by.count != null) result.followers = node.edge_followed_by.count;
        if (node.edge_follow && node.edge_follow.count != null) result.following = node.edge_follow.count;
        if (node.edge_owner_to_timeline_media && node.edge_owner_to_timeline_media.count != null) result.posts = node.edge_owner_to_timeline_media.count;
        // older/alternate shapes
        if (node.followed_by && node.followed_by.count != null) result.followers = result.followers || node.followed_by.count;
        if (node.followers != null && typeof node.followers === 'number') result.followers = result.followers || node.followers;
        if (node.follower_count != null) result.followers = result.followers || node.follower_count;
        if (node.edge_media_count != null) result.posts = result.posts || node.edge_media_count;
      }
      return result;
    };

    const fromShared = tryStructuredCounts(sharedData);
    const fromNext = tryStructuredCounts(nextData);
    const fromJsonLd = {
      followers: extractFollowersFromJSON(jsonLd),
      following: extractFollowingFromJSON(jsonLd),
      posts: extractPostsFromJSON(jsonLd)
    };

    data.followers = fromShared.followers || fromNext.followers || fromJsonLd.followers || null;
    data.following = extractText($, [
      'a[href$="/following/"] span',
      'a[href*="/following/"] span[dir="auto"]',
      'a[role="link"][href$="/following/"] span',
      'a[href*="/following/"] span:last-child',
      "window.location.pathname.replace(/\\//g, '') + \"/following\""

    ]) || null;
    data.posts = fromShared.posts || fromNext.posts || fromJsonLd.posts || null;

    // Fallback: parse counts from meta description
    const metaDesc = extractText($, ['meta[property="og:description"]', 'meta[name="description"]'], true) || null;
    if (!data.followers) data.followers = extractCountFromText(metaDesc, 'followers');
    if (!data.following) data.following = extractCountFromText(metaDesc, 'following');
    if (!data.posts) data.posts = extractCountFromText(metaDesc, 'posts');

  } catch (error) {
    console.error('Error scraping Instagram profile:', error);
    // Return partial data if available
  }

  return data;
}

/**
 * Helper function to extract text using multiple selectors
 * @param {Object} $ - Cheerio instance
 * @param {Array<string>} selectors - Array of CSS selectors to try
 * @param {boolean} isMeta - Whether to extract from meta tag content attribute
 * @returns {string|null} Extracted text or null
 */
function extractText($, selectors, isMeta = false) {
  for (const selector of selectors) {
    const element = $(selector).first();
    if (element.length) {
      if (isMeta) {
        const content = element.attr('content');
        if (content) {
          // Extract username from meta content if needed
          if (content.includes('instagram.com/')) {
            const match = content.match(/instagram\.com\/([^\/\?]+)/);
            if (match) return match[1];
          }
          return content;
        }
      } else {
        const text = element.text().trim();
        if (text) {
          return text;
        }
      }
    }
  }
  return null;
}

/**
 * Extracts username from URL in meta tags
 */
function extractUsernameFromUrl($) {
  const urlMeta = $('meta[property="al:ios:url"]').attr('content') ||
                  $('meta[property="og:url"]').attr('content');
  
  if (urlMeta) {
    const match = urlMeta.match(/instagram\.com\/([^\/\?]+)/);
    if (match) {
      return match[1];
    }
  }
  
  return null;
}

/**
 * Extracts JSON-LD structured data from HTML
 */
function extractJSONLD($) {
  const jsonLdScripts = $('script[type="application/ld+json"]');
  
  for (let i = 0; i < jsonLdScripts.length; i++) {
    try {
      const content = $(jsonLdScripts[i]).html();
      if (content) {
        const parsed = JSON.parse(content);
        return parsed;
      }
    } catch (e) {
      // Continue to next script
    }
  }
  
  return null;
}

/**
 * Attempt to extract window._sharedData JSON embedded in scripts
 */
function extractSharedData($) {
  const scripts = $('script');
  for (let i = 0; i < scripts.length; i++) {
    const html = $(scripts[i]).html();
    if (!html) continue;
    const m = html.match(/window\._sharedData\s*=\s*(\{.+\})\s*;/s);
    if (m && m[1]) {
      try {
        return JSON.parse(m[1]);
      } catch (e) {
        continue;
      }
    }
  }
  return null;
}

/**
 * Extract JSON from Next.js __NEXT_DATA__ script if present
 */
function extractNextData($) {
  const el = $('#__NEXT_DATA__');
  if (el && el.length) {
    try {
      return JSON.parse(el.html());
    } catch (e) {
      return null;
    }
  }
  return null;
}

/**
 * Recursively find an object which contains all provided keys
 */
function findObjectWithKeys(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  const hasAll = keys.every(k => Object.prototype.hasOwnProperty.call(obj, k));
  if (hasAll) return obj;
  for (const k in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
    try {
      const child = obj[k];
      const found = findObjectWithKeys(child, keys);
      if (found) return found;
    } catch (e) {
      // ignore
    }
  }
  return null;
}

/**
 * Extracts follower count from JSON-LD data
 */
function extractFollowersFromJSON(jsonLd) {
  if (!jsonLd) return null;
  
  // Try different possible structures
  if (jsonLd.interactionStatistic) {
    for (const stat of jsonLd.interactionStatistic) {
      if (stat.interactionType && 
          (stat.interactionType.includes('follower') || stat.interactionType.includes('Follower'))) {
        return stat.userInteractionCount || null;
      }
    }
  }
  
  // Try direct properties
  if (jsonLd.followerCount) return jsonLd.followerCount;
  if (jsonLd.followers) return jsonLd.followers;
  
  return null;
}

/**
 * Extracts following count from JSON-LD data
 */
function extractFollowingFromJSON(jsonLd) {
  if (!jsonLd) return null;
  
  if (jsonLd.interactionStatistic) {
    for (const stat of jsonLd.interactionStatistic) {
      if (stat.interactionType && stat.interactionType.includes('following')) {
        return stat.userInteractionCount || null;
      }
    }
  }
  
  if (jsonLd.followingCount) return jsonLd.followingCount;
  if (jsonLd.following) return jsonLd.following;
  
  return null;
}

/**
 * Extracts post count from JSON-LD data
 */
function extractPostsFromJSON(jsonLd) {
  if (!jsonLd) return null;
  
  if (jsonLd.interactionStatistic) {
    for (const stat of jsonLd.interactionStatistic) {
      if (stat.interactionType && stat.interactionType.includes('post')) {
        return stat.userInteractionCount || null;
      }
    }
  }
  
  if (jsonLd.postCount) return jsonLd.postCount;
  if (jsonLd.posts) return jsonLd.posts;
  
  return null;
}

/**
 * Extracts count from text description
 * @param {string} text - Text to search
 * @param {string} type - Type of count (followers, following, posts)
 * @returns {number|null}
 */
function extractCountFromText(text, type) {
  if (!text) return null;
  
  // Pattern: "X followers", "X following", "X posts"
  const patterns = {
    followers: /(\d+(?:,\d+)*(?:\.\d+)?[KMB]?)\s*(?:followers|Followers|FOLLOWERS)/i,
    following: /(\d+(?:,\d+)*(?:\.\d+)?[KMB]?)\s*(?:following|Following|FOLLOWING)/i,
    posts: /(\d+(?:,\d+)*(?:\.\d+)?[KMB]?)\s*(?:posts|Posts|POSTS)/i
  };
  
  const pattern = patterns[type];
  if (!pattern) return null;
  
  const match = text.match(pattern);
  if (match) {
    return parseCount(match[1]);
  }
  
  return null;
}

/**
 * Parses count string (e.g., "1.2K" -> 1200, "5M" -> 5000000)
 */
function parseCount(str) {
  if (!str) return null;
  
  str = str.replace(/,/g, '').trim().toUpperCase();
  
  const multipliers = {
    'K': 1000,
    'M': 1000000,
    'B': 1000000000
  };
  
  for (const [suffix, multiplier] of Object.entries(multipliers)) {
    if (str.endsWith(suffix)) {
      const num = parseFloat(str.slice(0, -1));
      return Math.floor(num * multiplier);
    }
  }
  
  return parseInt(str, 10) || null;
}

module.exports = {
  scrape
};