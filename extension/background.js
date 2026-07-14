const API_URL = "http://localhost:5000/api/predict-url";
const CACHE_TTL = 3600000; // Cache duration in ms (1 hour)

// Check if a URL should be checked
function shouldCheckUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    // Ignore internal protocols, extensions and common safelists
    const ignoredProtocols = ['chrome:', 'chrome-extension:', 'edge:', 'about:', 'file:', 'data:'];
    if (ignoredProtocols.includes(parsed.protocol)) return false;

    const ignoredHostnames = ['localhost', '127.0.0.1'];
    if (ignoredHostnames.includes(parsed.hostname)) return false;

    return true;
  } catch (e) {
    return false;
  }
}

// Perform scan using local cache or API call
async function scanUrl(url) {
  if (!shouldCheckUrl(url)) return null;

  try {
    // 1. Check local cache
    const key = `scan:${url}`;
    const cache = await chrome.storage.local.get(key);
    const cachedData = cache[key];

    if (cachedData && (Date.now() - cachedData.timestamp < CACHE_TTL)) {
      console.log(`[Cache Hit] ${url}`);
      return cachedData.result;
    }

    // 2. Query Backend API
    console.log(`[API Request] Scanning URL: ${url}`);
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const result = await response.json();

    // 3. Cache the result
    await chrome.storage.local.set({
      [key]: {
        timestamp: Date.now(),
        result: result
      }
    });

    return result;
  } catch (e) {
    console.error("Error checking URL:", e);
    return null;
  }
}

// Update Badge based on Scan Result
function updateBadge(tabId, result) {
  if (!result) {
    chrome.action.setBadgeText({ tabId, text: "" });
    return;
  }

  if (result.is_phishing) {
    chrome.action.setBadgeText({ tabId, text: "!" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#ef4444" });
  } else {
    chrome.action.setBadgeText({ tabId, text: "✓" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#10b981" });
  }
}

// Listen for navigation / page updates
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url && shouldCheckUrl(changeInfo.url)) {
    const result = await scanUrl(changeInfo.url);
    updateBadge(tabId, result);
  }
});

// Listen for tab switching
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab && tab.url && shouldCheckUrl(tab.url)) {
      const result = await scanUrl(tab.url);
      updateBadge(activeInfo.tabId, result);
    } else {
      updateBadge(activeInfo.tabId, null);
    }
  } catch (e) {
    console.error("Error handling tab switch:", e);
  }
});
