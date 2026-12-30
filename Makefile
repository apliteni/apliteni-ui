.PHONY: check check-slow test test-slow test-react storybook storybook-order site kit-rules

check: test site

check-slow: test-slow test-react storybook storybook-order kit-rules

test:
	npm test

test-slow:
	npm run test:slow

test-react:
	npm test -w react

storybook:
	npm run build-storybook

# The built-order check in stories/storybook-redirects.test.js skips when the
# index is not built, because npm test runs before this target. Re-run it after
# the build with STORYBOOK_BUILT=1, which turns a missing index into a failure.
storybook-order:
	STORYBOOK_BUILT=1 node --test stories/storybook-redirects.test.js

# Measure each numbered kit rule on the stories changed since the merge base.
# Fails when Playwright (UI_PLAYWRIGHT), the merge base or the build is missing.
# why: docs/contributing.md
kit-rules: storybook
	node scripts/kit-rules.mjs

site:
	node site/build.mjs
