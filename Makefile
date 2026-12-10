.PHONY: check test test-react storybook site

check: test test-react storybook site

test:
	npm test

test-react:
	npm test -w react

storybook:
	npm run build-storybook

site:
	node site/build.mjs
