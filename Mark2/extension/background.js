// Background service worker (Manifest V3)
// Handles extension lifecycle and messaging

chrome.runtime.onInstalled.addListener(() => {
  console.log('Profile Scraper Extension installed');
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getPageHTML') {
    // This could be used for future enhancements
    sendResponse({ success: true });
  }
  return true; // Keep channel open for async response
});

