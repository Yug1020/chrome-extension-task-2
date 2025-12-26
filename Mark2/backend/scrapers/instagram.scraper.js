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
      'meta[property="og:username"]',
      'meta[name="username"]',
      'meta[property="al:ios:url"]'
    ], true) || extractUsernameFromUrl($) || null;

    // Display name
    data.displayName = extractText($, [
      'meta[property="og:title"]',
      'h1',
      'h2',
      '.x1heor9g'
    ]) || null;

    // Bio
    data.bio = extractText($, [
      'meta[property="og:description"]',
      'meta[name="description"]',
      '.-vDIg span',
      '.x7a106z'
    ]) || null;

    // Extract counts from meta tags (Instagram embeds data in JSON-LD or meta tags)
    // Try to find follower, following, and post counts
    const jsonLd = extractJSONLD($);
    
    if (jsonLd) {
      // Try to extract from JSON-LD structured data
      data.followers = extractFollowersFromJSON(jsonLd);
      data.following = extractFollowingFromJSON(jsonLd);
      data.posts = extractPostsFromJSON(jsonLd);
    }

    // Fallback: Try to extract from text patterns in HTML
    if (!data.followers) {
      const followerText = extractText($, [
        'meta[property="og:description"]',
        'meta[name="description"]'
      ]);
      data.followers = extractCountFromText(followerText, 'followers');
    }

    if (!data.following) {
      const followingText = extractText($, [
        'meta[property="og:description"]',
        'meta[name="description"]'
      ]);
      data.following = extractCountFromText(followingText, 'following');
    }

    if (!data.posts) {
      const postText = extractText($, [
        'meta[property="og:description"]',
        'meta[name="description"]'
      ]);
      data.posts = extractCountFromText(postText, 'posts');
    }

    // Profile URL
    data.profileUrl = $('meta[property="og:url"]').attr('content') || 
                      $('link[rel="canonical"]').attr('href') || 
                      null;

    // Profile picture URL
    data.profilePicture = $('meta[property="og:image"]').attr('content') || null;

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