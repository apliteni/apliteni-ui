.PHONY: check test test-react storybook storybook-order site

check: test test-react storybook storybook-order site

test:
	npm test

test-react:
	npm test -w react

storybook:
	npm run build-storybook

# The built-order check in stories/storybook-redirects.test.js skips when the
# index is not built, because npm test runs before this target. Re-run it after
# the build with STORYBOOK_BUILT=1, which turns a missing index into a failure.
storybook-order:
	STORYBOOK_BUILT=1 node --test stories/storybook-redirects.test.js

site:
	node site/build.mjs
