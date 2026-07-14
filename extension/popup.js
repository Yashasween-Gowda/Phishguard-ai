const API_BASE = "http://localhost:5000/api";
const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

document.addEventListener("DOMContentLoaded", async () => {
  const targetUrlEl = document.getElementById("target-url");
  const connStatusEl = document.getElementById("connection-status");
  const scanBtn = document.getElementById("scan-btn");
  const errorBox = document.getElementById("error-box");
  const loadingState = document.getElementById("loading-state");
  const resultState = document.getElementById("result-state");

  // Elements for results
  const gaugeFill = document.getElementById("gauge-fill");
  const gaugeText = document.getElementById("gauge-text");
  const verdictLabel = document.getElementById("verdict-label");
  const severityLabel = document.getElementById("severity-label");
  const confidenceText = document.getElementById("confidence-text");
  const confidenceFill = document.getElementById("confidence-fill");
  const indicatorsList = document.getElementById("indicators-list");
  const googleStatus = document.getElementById("google-status");
  const googleDesc = document.getElementById("google-desc");
  const vtStatus = document.getElementById("vt-status");
  const vtDesc = document.getElementById("vt-desc");

  let activeTabUrl = "";

  // Initialize dasharray for radial gauge
  gaugeFill.style.strokeDasharray = CIRCUMFERENCE;
  gaugeFill.style.strokeDashoffset = CIRCUMFERENCE;

  // 1. Check API Connection
  try {
    const res = await fetch(`${API_BASE}/stats`);
    if (res.ok) {
      connStatusEl.textContent = "ONLINE";
      connStatusEl.className = "status online";
    } else {
      connStatusEl.textContent = "OFFLINE";
      connStatusEl.className = "status offline";
    }
  } catch (e) {
    connStatusEl.textContent = "OFFLINE";
    connStatusEl.className = "status offline";
  }

  // 2. Get current active tab URL
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs[0]) {
      activeTabUrl = tabs[0].url;
      targetUrlEl.textContent = activeTabUrl;
      targetUrlEl.title = activeTabUrl;

      // Check if URL is scan-able
      if (!shouldCheckUrl(activeTabUrl)) {
        targetUrlEl.textContent = "System / Internal page";
        scanBtn.disabled = true;
        scanBtn.style.opacity = 0.5;
        scanBtn.style.pointerEvents = "none";
        return;
      }

      // 3. Look for cached result first
      const key = `scan:${activeTabUrl}`;
      const cache = await chrome.storage.local.get(key);
      if (cache[key]) {
        displayResult(cache[key].result);
      }
    }
  } catch (err) {
    console.error("Error query tabs:", err);
  }

  // 4. Set up Scan Button listener
  scanBtn.addEventListener("click", async () => {
    if (!activeTabUrl) return;

    errorBox.classList.add("hidden");
    resultState.classList.add("hidden");
    loadingState.classList.remove("hidden");
    scanBtn.disabled = true;

    try {
      const response = await fetch(`${API_BASE}/predict-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: activeTabUrl })
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || err.error || `Server responded with status ${response.status}`);
      }

      const data = await response.json();
      
      // Update Cache
      const cacheKey = `scan:${activeTabUrl}`;
      await chrome.storage.local.set({
        [cacheKey]: {
          timestamp: Date.now(),
          result: data
        }
      });

      displayResult(data);
    } catch (err) {
      errorBox.textContent = `Scan failed: ${err.message}`;
      errorBox.classList.remove("hidden");
    } finally {
      loadingState.classList.add("hidden");
      scanBtn.disabled = false;
    }
  });

  // Display scan result in UI
  function displayResult(result) {
    resultState.classList.remove("hidden");

    // Gauge Score
    const score = result.threat_score;
    const pct = Math.round(score * 100);
    gaugeText.textContent = `${pct}%`;

    // Radial Dashoffset
    const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;
    gaugeFill.style.strokeDashoffset = offset;

    // Severity & Color assignments
    let strokeColor = "#10b981"; // safe green
    if (pct >= 70) {
      strokeColor = "#ef4444"; // phishing red
    } else if (pct >= 40) {
      strokeColor = "#f59e0b"; // warning orange
    }
    gaugeFill.style.stroke = strokeColor;

    // Verdict Badge
    verdictLabel.textContent = result.prediction.toUpperCase();
    verdictLabel.style.color = result.is_phishing ? "#ef4444" : "#10b981";

    // Risk level
    severityLabel.textContent = `${result.risk_level} RISK`;
    
    // Confidence Meter
    const confPct = Math.round(result.confidence * 100);
    confidenceText.textContent = `${confPct}%`;
    confidenceFill.style.width = `${confPct}%`;

    // Heuristics Flags
    indicatorsList.innerHTML = "";
    const flags = result.heuristics_flags || [];
    const indicators = result.suspicious_indicators || [];

    if (indicators.length === 0 && flags.length === 0) {
      indicatorsList.innerHTML = `
        <div class="indicator-item text-center" style="justify-content: center;">
          <span class="indicator-title" style="color: #10b981; font-weight: bold;">✓ No threats or triggers flagged</span>
        </div>
      `;
    } else {
      // Map out lexical indicators
      indicators.forEach(ind => {
        const item = document.createElement("div");
        item.className = "indicator-item";
        
        const titleSpan = document.createElement("span");
        titleSpan.className = "indicator-title";
        titleSpan.textContent = ind.indicator;
        
        const badgeSpan = document.createElement("span");
        badgeSpan.className = `indicator-badge badge-${ind.severity.toLowerCase()}`;
        badgeSpan.textContent = ind.severity;

        item.appendChild(titleSpan);
        item.appendChild(badgeSpan);
        indicatorsList.appendChild(item);
      });

      // Map out heuristic flags
      flags.forEach(flag => {
        const item = document.createElement("div");
        item.className = "indicator-item";
        
        const titleSpan = document.createElement("span");
        titleSpan.className = "indicator-title";
        titleSpan.textContent = `Rule: ${flag}`;
        
        const badgeSpan = document.createElement("span");
        badgeSpan.className = "indicator-badge badge-medium";
        badgeSpan.textContent = "HEURISTIC";

        item.appendChild(titleSpan);
        item.appendChild(badgeSpan);
        indicatorsList.appendChild(item);
      });
    }

    // Google Safe Browsing
    const gsb = result.external_intel?.google_safe_browsing;
    if (gsb) {
      googleStatus.textContent = gsb.is_threat ? "Listed" : "Clean";
      googleStatus.className = `api-badge ${gsb.is_threat ? 'badge-threat' : 'badge-clean'}`;
      googleDesc.textContent = gsb.is_threat
        ? `Flagged: ${gsb.threat_types.join(", ")}`
        : "Not listed on threat databases.";
    } else {
      googleStatus.textContent = "Inactive";
      googleStatus.className = "api-badge badge-skipped";
      googleDesc.textContent = "Google Safe Browsing is not active.";
    }

    // VirusTotal
    const vt = result.external_intel?.virustotal;
    if (vt) {
      if (vt.skipped) {
        vtStatus.textContent = "Skipped";
        vtStatus.className = "api-badge badge-skipped";
        vtDesc.textContent = vt.reason || "Bypassed (quota protection).";
      } else if (vt.no_report) {
        vtStatus.textContent = "No Report";
        vtStatus.className = "api-badge badge-clean";
        vtDesc.textContent = "URL has not been scanned yet.";
      } else {
        vtStatus.textContent = vt.malicious_count > 0 ? "Flagged" : "Clean";
        vtStatus.className = `api-badge ${vt.malicious_count > 0 ? 'badge-threat' : 'badge-clean'}`;
        vtDesc.textContent = `${vt.malicious_count} / ${vt.total_scanners} AV scanners detected threat.`;
      }
    } else {
      vtStatus.textContent = "Inactive";
      vtStatus.className = "api-badge badge-skipped";
      vtDesc.textContent = "VirusTotal is not active.";
    }
  }

  // Check if a URL should be checked (same logic as background.js)
  function shouldCheckUrl(url) {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      const ignoredProtocols = ['chrome:', 'chrome-extension:', 'edge:', 'about:', 'file:', 'data:'];
      if (ignoredProtocols.includes(parsed.protocol)) return false;

      const ignoredHostnames = ['localhost', '127.0.0.1'];
      if (ignoredHostnames.includes(parsed.hostname)) return false;

      return true;
    } catch (e) {
      return false;
    }
  }
});
