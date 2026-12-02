# Privacy Policy — NewTab Target

**Last updated: 2026-12-02**

NewTab Target is a browser extension that redirects new tabs to a URL you configure.
This policy explains exactly what it does with data. In short: **it does not collect,
transmit, or sell anything.**

## What the extension stores

Your settings are stored with `chrome.storage.sync` under your own Chrome profile:

- the target URL (or URLs), and the mode you picked
- optional rules (match pattern → target)
- display options such as countdown length and pinned-tab handling

This is the only data the extension writes. It never leaves your browser except as part
of Chrome's own profile sync, which is operated by Google under
[Google's privacy policy](https://policies.google.com/privacy) and is not controlled by
this extension.

## What the extension reads

- **Settings** — to decide where a new tab should go.
- **Whether a tab is pinned** — via the `tabs` permission, so that pinned tabs can be
  handled separately when you enable that option.
- **The reachability of your configured target** — an HTTP request is made to the URL
  *you* entered, and only to that URL. The response is used solely to decide whether to
  navigate or to show a "start it" card.

The extension does **not** read page contents, does not record browsing history, does not
inject scripts into pages, and does not observe your network traffic.

## Network requests

There is exactly one kind of outbound request: a reachability probe to the target URL you
configured. No other server is contacted. There is no analytics, no telemetry, no crash
reporting, no advertising, and no remote code.

## Data sharing

None. Nothing is sold, rented, or shared with third parties.

## Permissions explained

| Permission | Purpose |
| --- | --- |
| `storage` | Remember your settings. |
| `tabs` | Create a separate tab when you choose "open beside it", or when a pinned tab triggers the target. |
| `optional_host_permissions` | Requested only if you click **Grant access** in the settings page. It allows reading the real HTTP status of your target instead of just "something answered". Declining it changes nothing else. |

## Children

The extension is a general-purpose utility and is not directed at children.

## Changes

If this policy changes, the update will be published in this repository with a new
"Last updated" date.

## Contact

Open an issue at
<https://github.com/xiaohaoxing/newtab-target/issues>.