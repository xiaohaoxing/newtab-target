# Contributing

Thanks for taking a look. This is a deliberately small extension; keeping it small is a feature.

## Ground rules

- **No new permissions** without a strong reason and a note in the PR description. `storage` and
  `tabs` are the only ones expected.
- **No remote code, no analytics, no external requests** other than the configured target.
- **No build step.** Plain ES modules, loaded directly by Chrome.

## Local workflow

```bash
git clone <repo> && cd newtab-target
npm test
npm run lint
```

Then load `src/` through `chrome://extensions/` → *Load unpacked*. After editing, press the
reload arrow on the extension card; new tabs pick up the change immediately.

## Opening a PR

- Describe the user-visible behaviour change, not just the diff.
- Add or update a test in `test/` when you touch `src/shared/config.js`.
- Keep commits scoped; "fix redirect loop" beats "misc changes".
