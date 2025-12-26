# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Start the Backend Server

```bash
cd backend
npm install
npm start
```

You should see:
```
🚀 Server running on http://localhost:3000
📡 Ready to receive scraping requests
```

### Step 2: Load the Chrome Extension

1. Open Chrome
2. Go to `chrome://extensions/`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked**
5. Select the `extension` folder from this project

### Step 3: Test on LinkedIn

1. **Log in** to LinkedIn in Chrome (manually)
2. Navigate to any LinkedIn profile: `https://www.linkedin.com/in/username`
3. Click the **extension icon** in Chrome toolbar
4. Verify it shows "✅ LinkedIn Profile Page"
5. Click **"Send Page to Backend"**
6. View the extracted data in the popup

### Step 4: Test on Instagram

1. **Log in** to Instagram in Chrome (manually)
2. Navigate to any Instagram profile: `https://www.instagram.com/username`
3. Click the **extension icon** in Chrome toolbar
4. Verify it shows "✅ Instagram Profile Page"
5. Click **"Send Page to Backend"**
6. View the extracted data in the popup

## ✅ Verification Checklist

- [ ] Backend server is running on port 3000
- [ ] Extension is loaded in Chrome
- [ ] Extension icon appears in toolbar
- [ ] Can see popup when clicking extension icon
- [ ] LinkedIn profile detection works
- [ ] Instagram profile detection works
- [ ] Data extraction returns results

## 🐛 Common Issues

**Backend won't start:**
- Check if port 3000 is already in use
- Run `npm install` in backend folder
- Check Node.js version (requires Node 14+)

**Extension not loading:**
- Verify all files are in `extension` folder
- Check Chrome extensions page for error messages
- Ensure manifest.json is valid JSON

**No data extracted:**
- Make sure you're logged in to LinkedIn/Instagram
- Verify you're on a profile page (not post/page)
- Check backend console for errors
- DOM structure may have changed (update selectors)

**CORS errors:**
- Verify backend CORS is enabled (already configured)
- Check backend is running on correct port
- Verify extension permissions in manifest.json

## 📝 Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Customize scrapers for your specific needs
- Add error handling improvements
- Extend to support more platforms

