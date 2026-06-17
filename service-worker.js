const DEFAULT_BLOCKLIST = [
  "facebook.com",
  "instagram.com",
  "twitter.com",
  "x.com",
  "tiktok.com",
  "reddit.com",
  "youtube.com"
];

function normalizeDomain(input) {
  if (!input) {
    return null;
  }

  let value = String(input).trim().toLowerCase();
  if (!value) {
    return null;
  }

  if (!value.includes("://")) {
    value = `https://${value}`;
  }

  try {
    const url = new URL(value);
    let hostname = url.hostname.replace(/\.$/, "");

    if (hostname.startsWith("www.")) {
      hostname = hostname.slice(4);
    }

    return hostname || null;
  } catch {
    return null;
  }
}

async function getBlocklist() {
  const { blockedDomains } = await chrome.storage.sync.get("blockedDomains");
  const source = Array.isArray(blockedDomains) ? blockedDomains : DEFAULT_BLOCKLIST;

  return source
    .map(normalizeDomain)
    .filter(Boolean)
    .filter((domain, index, list) => list.indexOf(domain) === index);
}

async function ensureDefaults() {
  const { blockedDomains, blockingEnabled } = await chrome.storage.sync.get([
    "blockedDomains",
    "blockingEnabled"
  ]);

  if (!Array.isArray(blockedDomains)) {
    await chrome.storage.sync.set({ blockedDomains: DEFAULT_BLOCKLIST });
  }

  if (typeof blockingEnabled !== "boolean") {
    await chrome.storage.sync.set({ blockingEnabled: true });
  }
}

function isBlockedHost(hostname, blockedDomains) {
  const normalizedHost = normalizeDomain(hostname);
  if (!normalizedHost) {
    return false;
  }

  return blockedDomains.some((blockedDomain) => {
    return (
      normalizedHost === blockedDomain ||
      normalizedHost.endsWith(`.${blockedDomain}`)
    );
  });
}

async function closeTabIfBlocked(tabId, urlString) {
  if (typeof tabId !== "number" || !urlString) {
    return;
  }

  const { blockingEnabled = true } = await chrome.storage.sync.get("blockingEnabled");
  if (!blockingEnabled) {
    return;
  }

  let url;
  try {
    url = new URL(urlString);
  } catch {
    return;
  }

  if (!/^https?:$/.test(url.protocol)) {
    return;
  }

  const blockedDomains = await getBlocklist();
  if (!isBlockedHost(url.hostname, blockedDomains)) {
    return;
  }

  try {
    await chrome.tabs.remove(tabId);
  } catch {
    // The tab may already be gone or not removable.
  }
}

chrome.runtime.onInstalled.addListener(() => {
  void ensureDefaults();
});

chrome.runtime.onStartup.addListener(() => {
  void ensureDefaults();
});

chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) {
    return;
  }

  void closeTabIfBlocked(details.tabId, details.url);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== "loading" || !tab.url) {
    return;
  }

  void closeTabIfBlocked(tabId, tab.url);
});
