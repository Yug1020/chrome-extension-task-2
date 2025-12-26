// Popup script - handles UI interactions
document.addEventListener('DOMContentLoaded', async () => {
  const sendBtn = document.getElementById('send-btn');
  const currentUrlEl = document.getElementById('current-url');
  const pageTypeEl = document.getElementById('page-type');
  const statusEl = document.getElementById('status');
  const resultSection = document.getElementById('result-section');
  const resultData = document.getElementById('result-data');

  // Get current active tab
  let currentTab;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTab = tabs[0];
    
    if (currentTab.url) {
      currentUrlEl.textContent = currentTab.url;
      updatePageType(currentTab.url);
    } else {
      showStatus('Unable to get current page URL', 'error');
      currentUrlEl.textContent = 'N/A';
    }
  } catch (error) {
    showStatus('Error accessing tab: ' + error.message, 'error');
    currentUrlEl.textContent = 'Error';
  }

  // Check if page is supported
  function updatePageType(url) {
    if (url.includes('linkedin.com/in/')) {
      pageTypeEl.textContent = '✅ LinkedIn Profile Page';
      pageTypeEl.className = 'page-type';
      sendBtn.disabled = false;
    } else if (url.includes('instagram.com/')) {
      pageTypeEl.textContent = '✅ Instagram Profile Page';
      pageTypeEl.className = 'page-type';
      sendBtn.disabled = false;
    } else {
      pageTypeEl.textContent = '❌ Unsupported Page';
      pageTypeEl.className = 'page-type unsupported';
      sendBtn.disabled = true;
      showStatus('This extension only works on LinkedIn and Instagram profile pages', 'error');
    }
  }

  // Send button click handler
  sendBtn.addEventListener('click', async () => {
    if (!currentTab || !currentTab.id) {
      showStatus('No active tab found', 'error');
      return;
    }

    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending...';
    showStatus('Capturing page HTML...', 'info');
    resultSection.classList.add('hidden');

    try {
      // Inject content script to capture HTML
      const results = await chrome.scripting.executeScript({
        target: { tabId: currentTab.id },
        func: capturePageHTML
      });

      if (!results || !results[0] || !results[0].result) {
        throw new Error('Failed to capture page HTML');
      }

      const { url, html } = results[0].result;

      showStatus('Sending to backend...', 'info');

      // Send to backend
      const response = await fetch('http://localhost:3000/scrape-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url, html })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      
      showStatus('✅ Successfully scraped!', 'success');
      resultSection.classList.remove('hidden');
      resultData.textContent = JSON.stringify(data, null, 2);
      
    } catch (error) {
      showStatus('Error: ' + error.message, 'error');
      console.error('Error:', error);
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send Page to Backend';
    }
  });

  function showStatus(message, type) {
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
  }
});

// Function to capture HTML (injected into page context)
function capturePageHTML() {
  return {
    url: window.location.href,
    html: document.documentElement.outerHTML
  };
}

