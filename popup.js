const domainInput = document.querySelector("#domain-input");
const addDomainButton = document.querySelector("#add-domain");
const addCurrentSiteButton = document.querySelector("#add-current-site");
const openOptionsButton = document.querySelector("#open-options");
const domainList = document.querySelector("#domain-list");
const statusMessage = document.querySelector("#status-message");
const blockingToggle = document.querySelector("#blocking-toggle");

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

async function getBlockedDomains() {
  const { blockedDomains = [] } = await chrome.storage.sync.get("blockedDomains");
  return blockedDomains;
}

async function getBlockingEnabled() {
  const { blockingEnabled = true } = await chrome.storage.sync.get("blockingEnabled");
  return blockingEnabled;
}

async function saveBlockedDomains(blockedDomains) {
  await chrome.storage.sync.set({ blockedDomains });
}

async function saveBlockingEnabled(blockingEnabled) {
  await chrome.storage.sync.set({ blockingEnabled });
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.dataset.state = isError ? "error" : "success";
}

function clearStatus() {
  statusMessage.textContent = "";
  delete statusMessage.dataset.state;
}

function renderBlockingState(blockingEnabled) {
  blockingToggle.checked = blockingEnabled;
  blockingToggle.setAttribute(
    "aria-checked",
    blockingEnabled ? "true" : "false"
  );
  setStatus(blockingEnabled ? "Blocking is on." : "Blocking is paused.");
}

function renderBlockedDomains(blockedDomains) {
  domainList.textContent = "";

  if (!blockedDomains.length) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.textContent = "No blocked websites yet.";
    domainList.append(emptyState);
    return;
  }

  blockedDomains.forEach((domain) => {
    const item = document.createElement("li");
    item.className = "domain-item";

    const label = document.createElement("span");
    label.className = "domain-pill";
    label.textContent = domain;

    const removeButton = document.createElement("button");
    removeButton.className = "remove-button";
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => removeDomain(domain));

    item.append(label, removeButton);
    domainList.append(item);
  });
}

async function refreshList() {
  const blockedDomains = await getBlockedDomains();
  renderBlockedDomains(blockedDomains);
}

async function addDomain(rawValue) {
  const normalized = normalizeDomain(rawValue);
  if (!normalized) {
    setStatus("Enter a valid domain like reddit.com.", true);
    return;
  }

  const blockedDomains = await getBlockedDomains();
  if (blockedDomains.includes(normalized)) {
    setStatus("That website is already blocked.", true);
    return;
  }

  const nextDomains = [...blockedDomains, normalized].sort();
  await saveBlockedDomains(nextDomains);
  domainInput.value = "";
  clearStatus();
  await refreshList();
  setStatus(`${normalized} is now blocked.`);
}

async function removeDomain(domainToRemove) {
  const blockedDomains = await getBlockedDomains();
  const nextDomains = blockedDomains.filter((domain) => domain !== domainToRemove);
  await saveBlockedDomains(nextDomains);
  await refreshList();
  setStatus(`${domainToRemove} was removed.`);
}

async function addCurrentTabDomain() {
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const currentDomain = normalizeDomain(activeTab?.url ?? "");

  if (!currentDomain) {
    setStatus("This tab cannot be blocked from the popup.", true);
    return;
  }

  await addDomain(currentDomain);
}

addDomainButton.addEventListener("click", () => {
  void addDomain(domainInput.value);
});

domainInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    void addDomain(domainInput.value);
  }
});

addCurrentSiteButton.addEventListener("click", () => {
  void addCurrentTabDomain();
});

blockingToggle.addEventListener("change", () => {
  void saveBlockingEnabled(blockingToggle.checked).then(() => {
    renderBlockingState(blockingToggle.checked);
  });
});

openOptionsButton.addEventListener("click", () => {
  void chrome.runtime.openOptionsPage();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") {
    return;
  }

  if (changes.blockedDomains) {
    void refreshList();
  }

  if (changes.blockingEnabled) {
    renderBlockingState(changes.blockingEnabled.newValue ?? true);
  }
});

void Promise.all([refreshList(), getBlockingEnabled()]).then(([, blockingEnabled]) => {
  renderBlockingState(blockingEnabled);
});
