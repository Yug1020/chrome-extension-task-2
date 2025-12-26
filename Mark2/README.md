# Profile Scraper Extension & Backend

A Chrome Extension (Manifest V3) and Node.js backend system that captures page HTML and extracts structured profile data from LinkedIn and Instagram profiles.

## 🏗️ Architecture Overview

### Clean Separation of Concerns

- **Chrome Extension**: Only responsible for capturing HTML and sending to backend
- **Backend**: Handles all scraping logic, URL detection, and data extraction

### Key Principles

✅ **No scraping logic in extension** - Extension only captures and sends HTML  
✅ **URL-based routing** - Backend detects platform and routes to appropriate scraper  
✅ **Modular scrapers** - Each platform has its own scraper module  
✅ **Graceful error handling** - Handles missing DOM elements and unsupported URLs  
✅ **No headless browsers** - Uses Cheerio for HTML parsing only  

---

## 📁 Project Structure

```
.
├── extension/                 # Chrome Extension (Manifest V3)
│   ├── manifest.json         # Extension manifest
│   ├── popup.html            # Extension popup UI
│   ├── popup.js              # Popup logic
│   ├── popup.css             # Popup styles
│   ├── background.js         # Service worker
│   └── content.js            # Content script (minimal)
│
├── backend/                   # Node.js Backend
│   ├── server.js             # Express server entry point
│   ├── scraperDispatcher.js  # Routes HTML to correct scraper
│   ├── routes/
│   │   └── scrapeProfile.route.js  # API route handler
│   ├── scrapers/
│   │   ├── linkedin.scraper.js     # LinkedIn profile scraper
│   │   └── instagram.scraper.js    # Instagram profile scraper
│   └── package.json          # Dependencies
│
└── README.md                 # This file
```

---

## 🚀 Setup Instructions

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

The server will run on `http://localhost:3000`

For development with auto-reload:
```bash
npm run dev
```

### Chrome Extension Setup

1. Open Chrome and navigate to `chrome://extensions/`

2. Enable "Developer mode" (toggle in top-right)

3. Click "Load unpacked"

4. Select the `extension` folder from this project

5. The extension icon should appear in your Chrome toolbar

---

## 🔄 How It Works

### Flow Diagram

```
User clicks button in popup
    ↓
Extension captures current tab URL + HTML
    ↓
POST request to backend: { url, html }
    ↓
Backend detects platform from URL
    ↓
Routes to appropriate scraper (LinkedIn/Instagram)
    ↓
Scraper parses HTML using Cheerio
    ↓
Extracts structured data
    ↓
Returns JSON response
    ↓
Extension displays results in popup
```

### URL Detection Logic

The backend uses pattern matching to detect platforms:

- **LinkedIn**: URL contains `linkedin.com/in/`
- **Instagram**: URL matches `instagram.com/{username}` (excludes posts/reels)

Detection happens in `backend/scraperDispatcher.js`:

```javascript
function detectPlatform(url) {
  if (url.includes('linkedin.com/in/')) return 'linkedin';
  if (/instagram\.com\/[^\/]+$/.test(url)) return 'instagram';
  return null;
}
```

---

## 📊 Data Extraction

### LinkedIn Profile Data

Extracted fields:
- `name` - Full name
- `headline` - Professional headline/bio line
- `location` - Location information
- `about` - About section text
- `followers` - Follower count (if available)
- `connections` - Connection count
- `profileUrl` - Profile URL

**Selectors used** (with fallbacks):
- Name: `h1.text-heading-xlarge`, `h1[data-anonymize="person-name"]`
- Headline: `.text-body-medium.break-words`
- Location: `.text-body-small.inline.t-black--light`
- About: `#about ~ .pvs-list__outer-container`

### Instagram Profile Data

Extracted fields:
- `username` - Instagram username
- `displayName` - Display name
- `bio` - Bio text
- `followers` - Follower count
- `following` - Following count
- `posts` - Post count
- `profileUrl` - Profile URL
- `profilePicture` - Profile picture URL

**Extraction methods**:
- Meta tags (`og:username`, `og:description`)
- JSON-LD structured data
- Text pattern matching

---

## 🧪 Testing

### Testing LinkedIn Profile

1. **Manual login**: Navigate to LinkedIn and log in manually
2. **Open profile**: Go to any LinkedIn profile (e.g., `https://www.linkedin.com/in/username`)
3. **Open extension**: Click the extension icon in Chrome toolbar
4. **Verify page type**: Should show "✅ LinkedIn Profile Page"
5. **Click button**: Click "Send Page to Backend"
6. **View results**: Check the JSON response in the popup

### Testing Instagram Profile

1. **Manual login**: Navigate to Instagram and log in manually
2. **Open profile**: Go to any Instagram profile (e.g., `https://www.instagram.com/username`)
3. **Open extension**: Click the extension icon in Chrome toolbar
4. **Verify page type**: Should show "✅ Instagram Profile Page"
5. **Click button**: Click "Send Page to Backend"
6. **View results**: Check the JSON response in the popup

### Testing Unsupported Pages

1. Navigate to any non-LinkedIn/Instagram page
2. Open extension popup
3. Should show "❌ Unsupported Page" and button will be disabled

### API Testing (Direct)

You can test the backend API directly using curl:

```bash
curl -X POST http://localhost:3000/scrape-profile \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.linkedin.com/in/example",
    "html": "<!doctype html><html>...</html>"
  }'
```

---

## 🔌 API Reference

### POST /scrape-profile

**Request Body:**
```json
{
  "url": "https://www.linkedin.com/in/username",
  "html": "<!doctype html>..."
}
```

**Success Response (200):**
```json
{
  "success": true,
  "platform": "linkedin",
  "data": {
    "name": "John Doe",
    "headline": "Software Engineer",
    "location": "San Francisco, CA",
    "about": "Experienced developer...",
    "followers": null,
    "connections": 500,
    "profileUrl": "https://www.linkedin.com/in/username"
  },
  "url": "https://www.linkedin.com/in/username"
}
```

**Error Response (400/500):**
```json
{
  "error": "Error message",
  "platform": null,
  "data": null
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "message": "Profile Scraper Backend is running"
}
```

---

## 🛡️ Error Handling

The system gracefully handles:

- **Missing DOM elements**: Returns `null` for unavailable fields
- **Unsupported URLs**: Returns clear error message
- **Invalid HTML**: Attempts to parse with fallbacks
- **Network errors**: Extension shows error in popup
- **Changed DOM structure**: Multiple selector fallbacks per field

---

## 🔧 Scraper Architecture

### Scraper Dispatcher

`scraperDispatcher.js` is the central router:
- Detects platform from URL
- Routes HTML to correct scraper
- Returns unified response format

### Individual Scrapers

Each scraper (`linkedin.scraper.js`, `instagram.scraper.js`):
- Accepts raw HTML string
- Uses Cheerio to parse DOM
- Extracts platform-specific fields
- Returns structured data object
- Handles missing fields safely

### Adding New Scrapers

To add a new platform scraper:

1. Create `backend/scrapers/newplatform.scraper.js`:
```javascript
const cheerio = require('cheerio');

async function scrape(html) {
  const $ = cheerio.load(html);
  // Extract data
  return { /* data */ };
}

module.exports = { scrape };
```

2. Update `scraperDispatcher.js`:
```javascript
const newPlatformScraper = require('./scrapers/newplatform.scraper');

// Add detection logic
function detectPlatform(url) {
  if (url.includes('newplatform.com/')) return 'newplatform';
  // ... existing logic
}

// Add routing
switch (platform) {
  case 'newplatform':
    data = await newPlatformScraper.scrape(html);
    break;
  // ... existing cases
}
```

3. Update extension manifest to include new domain in `host_permissions`

---

## ⚠️ Important Notes

### Authentication

- **No credential automation**: Users must manually log in to LinkedIn/Instagram
- **No captcha bypass**: Extension works with authenticated sessions only
- **Session-based**: Extension uses the user's existing browser session

### Limitations

- **DOM changes**: Social media sites frequently change their HTML structure
- **Rate limiting**: Be mindful of API request frequency
- **Data accuracy**: Some fields may be `null` if DOM structure changes
- **Private profiles**: Cannot access data from private profiles

### Best Practices

- Test scrapers regularly as platforms update their HTML
- Use multiple selector fallbacks for robustness
- Handle errors gracefully
- Respect platform terms of service

---

## 📝 Development Notes

### Extension Development

- Uses Manifest V3 (service worker instead of background page)
- Content script runs on LinkedIn/Instagram pages
- Popup uses `chrome.scripting.executeScript` to capture HTML
- No scraping logic in extension code

### Backend Development

- Express.js for HTTP server
- Cheerio for HTML parsing (lightweight, server-side jQuery)
- CORS enabled for extension communication
- Large JSON payload support (50MB limit for HTML)

---

## 🐛 Troubleshooting

### Extension not loading
- Check Chrome extensions page for errors
- Verify manifest.json is valid JSON
- Ensure all files are in the extension folder

### Backend not receiving requests
- Verify server is running on port 3000
- Check CORS settings
- Verify extension has correct permissions

### No data extracted
- DOM structure may have changed
- Check browser console for errors
- Verify you're logged in to the platform
- Check if profile is public

### Port already in use
- Change PORT in `backend/server.js`
- Update extension popup.js with new port

---

## 📄 License

MIT License - Feel free to use and modify as needed.

---

## 🤝 Contributing

When contributing:
1. Maintain clean separation of concerns
2. Add fallback selectors for robustness
3. Update README with new features
4. Test on both LinkedIn and Instagram
5. Handle errors gracefully

---

## 📞 Support

For issues or questions:
1. Check error messages in extension popup
2. Check backend console logs
3. Verify URL patterns match expected format
4. Ensure dependencies are installed

---

**Built with ❤️ following clean architecture principles**

