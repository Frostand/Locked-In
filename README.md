# Locked In

Locked In is a Manifest V3 Chromium extension that closes tabs whenever they navigate to a blocked domain, including any subdomains and subpages.

## Features

- Blocks common distracting sites by default
- Lets you add or remove blocked domains from the popup or full settings page
- Applies blocking to the root domain, subdomains, and any page path
- Closes blocked tabs automatically in Chrome, Dia, and other Chromium browsers

## Install locally

1. Open your Chromium browser and go to the extensions page.
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select this folder: `/Users/al1234/Documents/Locked in Extension`

## How blocking works

- Adding `reddit.com` blocks:
  - `reddit.com`
  - `www.reddit.com`
  - `old.reddit.com`
  - `reddit.com/r/productivity`
- Adding `news.ycombinator.com` blocks that hostname and its deeper subdomains, but not `ycombinator.com`.

## Files

- `manifest.json`: Extension manifest
- `service-worker.js`: Background blocker logic
- `popup.html`, `popup.js`: Quick add/remove interface
- `options.html`, `options.js`: Full settings page
- `ui.css`: Shared styling
