# Architecture Documentation

## 🏛️ System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Chrome Extension                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐            │
│  │  Popup   │  │ Background│  │ Content      │            │
│  │   UI     │  │  Worker   │  │   Script     │            │
│  └────┬─────┘  └──────────┘  └──────┬───────┘            │
│       │                              │                     │
│       │  chrome.scripting            │                     │
│       │  .executeScript()            │                     │
│       └──────────┬───────────────────┘                     │
│                  │                                           │
│                  │ Captures: { url, html }                  │
└──────────────────┼───────────────────────────────────────────┘
                   │
                   │ POST /scrape-profile
                   │ { url, html }
                   │
┌──────────────────┼───────────────────────────────────────────┐
│                  │         Backend Server                    │
│                  │                                            │
│         ┌────────▼──────────┐                               │
│         │  Express Router    │                               │
│         │  /scrape-profile    │                               │
│         └────────┬───────────┘                               │
│                  │                                            │
│         ┌────────▼──────────┐                               │
│         │ Scraper Dispatcher │                               │
│         │  detectPlatform()  │                               │
│         └────────┬───────────┘                               │
│                  │                                            │
│      ┌───────────┼───────────┐                              │
│      │           │           │                              │
│ ┌────▼─────┐ ┌──▼────────┐  │                              │
│ │ LinkedIn │ │ Instagram │  │                              │
│ │ Scraper  │ │  Scraper  │  │                              │
│ └────┬─────┘ └──┬────────┘  │                              │
│      │          │            │                              │
│      │ Cheerio  │ Cheerio    │                              │
│      │ Parsing  │ Parsing    │                              │
│      └──────────┼────────────┘                              │
│                 │                                            │
│      ┌──────────▼──────────┐                               │
│      │   Structured Data   │                               │
│      │   { platform, data } │                               │
│      └─────────────────────┘                               │
└──────────────────────────────────────────────────────────────┘
```

## 🔄 Data Flow

### 1. User Interaction Flow

```
User clicks extension icon
    ↓
Popup opens (popup.html)
    ↓
popup.js checks current tab URL
    ↓
Validates if page is LinkedIn/Instagram
    ↓
User clicks "Send Page to Backend"
    ↓
popup.js injects capturePageHTML() function
    ↓
Function captures: { url, html }
    ↓
POST request to backend
    ↓
Backend processes and returns data
    ↓
Popup displays results
```

### 2. Backend Processing Flow

```
Receive POST /scrape-profile
    ↓
Validate { url, html }
    ↓
scraperDispatcher.detectPlatform(url)
    ↓
Route to platform-specific scraper
    ↓
Scraper loads HTML with Cheerio
    ↓
Extract data using CSS selectors
    ↓
Return { platform, data }
    ↓
Send JSON response to extension
```

## 📦 Component Details

### Chrome Extension Components

#### manifest.json
- **Purpose**: Extension configuration
- **Key Features**:
  - Manifest V3 compliance
  - Permissions: `activeTab`, `tabs`, `scripting`
  - Host permissions for LinkedIn/Instagram
  - Content script injection

#### popup.html / popup.js / popup.css
- **Purpose**: User interface
- **Responsibilities**:
  - Display current page URL
  - Show page type (LinkedIn/Instagram/Unsupported)
  - Trigger HTML capture
  - Display results
- **No scraping logic** ✅

#### background.js
- **Purpose**: Service worker (Manifest V3)
- **Responsibilities**:
  - Extension lifecycle management
  - Message handling (for future enhancements)

#### content.js
- **Purpose**: Content script
- **Responsibilities**:
  - Runs on LinkedIn/Instagram pages
  - Currently minimal (can be extended)
- **No scraping logic** ✅

### Backend Components

#### server.js
- **Purpose**: Express server entry point
- **Responsibilities**:
  - Initialize Express app
  - Configure middleware (CORS, JSON parsing)
  - Route registration
  - Error handling
  - Server startup

#### routes/scrapeProfile.route.js
- **Purpose**: API endpoint handler
- **Responsibilities**:
  - Validate request body
  - Call scraper dispatcher
  - Format response
  - Error handling

#### scraperDispatcher.js
- **Purpose**: Router for scrapers
- **Responsibilities**:
  - URL pattern detection
  - Platform identification
  - Route HTML to correct scraper
  - Unified response format

#### scrapers/linkedin.scraper.js
- **Purpose**: LinkedIn-specific data extraction
- **Responsibilities**:
  - Parse LinkedIn HTML structure
  - Extract profile fields
  - Handle missing elements gracefully
  - Return structured data

#### scrapers/instagram.scraper.js
- **Purpose**: Instagram-specific data extraction
- **Responsibilities**:
  - Parse Instagram HTML structure
  - Extract profile fields
  - Parse JSON-LD data
  - Handle missing elements gracefully
  - Return structured data

## 🔍 URL Detection Logic

### Pattern Matching

```javascript
LinkedIn:  linkedin.com/in/{username}
Instagram: instagram.com/{username}  (excludes /p/, /reel/)
```

### Detection Function

```javascript
function detectPlatform(url) {
  if (url.includes('linkedin.com/in/')) return 'linkedin';
  if (/instagram\.com\/[^\/]+$/.test(url)) return 'instagram';
  return null; // Unsupported
}
```

## 🛡️ Error Handling Strategy

### Extension Level
- **Network errors**: Display in popup status
- **Invalid tab**: Show error message
- **Unsupported page**: Disable button, show message

### Backend Level
- **Invalid input**: Return 400 with error message
- **Unsupported URL**: Return error with platform: null
- **Scraping failures**: Return partial data with null fields
- **Server errors**: Return 500 with error details

### Scraper Level
- **Missing elements**: Return null for that field
- **Multiple selectors**: Try fallbacks sequentially
- **Parse errors**: Catch and return partial data

## 🔧 Extension Points

### Adding New Platform

1. **Create scraper**: `backend/scrapers/newplatform.scraper.js`
2. **Update dispatcher**: Add detection logic and routing
3. **Update manifest**: Add host permissions
4. **Update popup**: Add platform detection in UI

### Customizing Selectors

Each scraper uses multiple selector fallbacks:
```javascript
data.name = extractText($, [
  'selector1',  // Primary
  'selector2',  // Fallback 1
  'selector3'   // Fallback 2
]) || null;
```

Add new selectors to the array as DOM structure changes.

## 📊 Data Structures

### Request Format
```typescript
{
  url: string;   // Full page URL
  html: string;  // document.documentElement.outerHTML
}
```

### Response Format
```typescript
{
  success: boolean;
  platform: 'linkedin' | 'instagram' | null;
  data: {
    // Platform-specific fields
    [key: string]: string | number | null;
  };
  url: string;
}
```

### LinkedIn Data Structure
```typescript
{
  name: string | null;
  headline: string | null;
  location: string | null;
  about: string | null;
  followers: number | null;
  connections: number | null;
  profileUrl: string | null;
}
```

### Instagram Data Structure
```typescript
{
  username: string | null;
  displayName: string | null;
  bio: string | null;
  followers: number | null;
  following: number | null;
  posts: number | null;
  profileUrl: string | null;
  profilePicture: string | null;
}
```

## 🔐 Security Considerations

### Extension Security
- ✅ No credential storage
- ✅ No automation of login
- ✅ Uses user's existing session
- ✅ Limited permissions (only activeTab, tabs, scripting)
- ✅ Host permissions only for LinkedIn/Instagram

### Backend Security
- ✅ CORS enabled (configure for production)
- ✅ Input validation
- ✅ No external API calls
- ✅ No database credentials in code
- ⚠️ Large payload support (50MB) - consider rate limiting

## 🚀 Scalability Considerations

### Current Limitations
- Single-threaded Node.js
- In-memory processing
- No caching
- No rate limiting

### Future Enhancements
- Add Redis for caching
- Implement rate limiting
- Add database storage
- Queue system for batch processing
- Multiple worker processes

## 📝 Code Quality Principles

1. **Separation of Concerns**: Extension ≠ Scraping logic
2. **Single Responsibility**: Each module has one job
3. **Error Resilience**: Graceful degradation
4. **Maintainability**: Clear structure, documented code
5. **Extensibility**: Easy to add new platforms

