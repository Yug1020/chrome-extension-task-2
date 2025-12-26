// Content script - runs on LinkedIn and Instagram pages
// Currently minimal - popup.js handles HTML capture via executeScript
// This file can be used for future enhancements like page monitoring

console.log('Profile Scraper content script loaded');

// Detect if we're on a supported page
const url = window.location.href;
if (url.includes('linkedin.com/in/') || url.includes('instagram.com/')) {
  console.log('Supported profile page detected:', url);
}

