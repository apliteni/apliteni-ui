import path from 'node:path';

// Pure resolver for entries in stories/guidelines/references.json.
//
// An entry cites a line of a repo file by its text, not by a line number, so a
// line that moves up or down stays found while text that is removed still fails.
// The resolver takes the cited file's text and one entry, and returns problems
// as strings; an empty array means the entry resolves.
//
// An entry is { file, pattern, after? }. Without `after`, the pattern must sit
// on exactly one line. With `after`, the anchor must sit on exactly one line,
// and the first line at or after it that holds the pattern must sit inside the
// block that the anchor line opens, counted by braces.

// 0-based indexes of every line that contains `needle`.
const linesWith = (lines, needle) => {
  const found = [];
  lines.forEach((line, index) => {
    if (line.includes(needle)) found.push(index);
  });
  return found;
};

// 0-based indexes of every line whose trimmed text IS `text`. An anchor names a
// line — the CSS selector or the TS function line — so it matches the whole
// line, not a fragment of it.
const anchorLines = (lines, text) => {
  const found = [];
  lines.forEach((line, index) => {
    if (line.trim() === text) found.push(index);
  });
  return found;
};

// A `//` comment ends a line in a JS-family file; CSS has no such comment.
const lineCommentFile = /\.(?:js|mjs|ts|tsx)$/;

// The last line of the block an anchor line opens. The block runs from the
// anchor line until its brace depth returns to zero after it opened. Braces are
// counted only outside `/* ... */` comments, `'...'`, `"..."`, `` `...` `` strings
// and, in a JS-family file, a `//` comment, so a brace that is quoted or in a
// comment does not move the block's end. A comment or a template string may
// cross lines, so the scan carries them. If the anchor line opens no brace by
// its end, the block is the anchor line alone.
export function blockEnd(lines, anchorIndex, file) {
  const lineComments = lineCommentFile.test(file);
  let depth = 0;
  let opened = false;
  let blockComment = false;
  let quote = '';

  const scan = (line) => {
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (blockComment) {
        if (ch === '*' && line[i + 1] === '/') { blockComment = false; i += 1; }
        continue;
      }
      if (quote) {
        if (ch === '\\') i += 1;
        else if (ch === quote) quote = '';
        continue;
      }
      if (lineComments && ch === '/' && line[i + 1] === '/') break;
      if (ch === '/' && line[i + 1] === '*') { blockComment = true; i += 1; continue; }
      if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
      if (ch === '{') { depth += 1; opened = true; }
      else if (ch === '}') depth -= 1;
    }
  };

  scan(lines[anchorIndex]);
  if (!opened || depth <= 0) return anchorIndex;
  for (let i = anchorIndex + 1; i < lines.length; i += 1) {
    scan(lines[i]);
    if (depth <= 0) return i;
  }
  return lines.length - 1;
}

// Locate the line an entry cites and the problems that keep it from resolving.
// `line` is the 0-based index of the cited line, or -1 when it does not resolve.
export function locate(fileText, entry) {
  const problems = [];

  if (entry && Object.prototype.hasOwnProperty.call(entry, 'ref')) {
    problems.push('a reference no longer carries `ref` — write `file` and `pattern` instead');
  }
  const file = entry && entry.file;
  const pattern = entry && entry.pattern;
  const after = entry && entry.after;
  if (typeof file !== 'string' || file.trim() === '') {
    problems.push('a reference needs a `file`');
  }
  if (typeof pattern !== 'string' || pattern === '') {
    problems.push('a reference needs a `pattern`');
  }

  if (problems.length) return { line: -1, problems };

  const lines = fileText.split('\n');
  const patternLines = linesWith(lines, pattern);

  if (after === undefined || after === null) {
    if (patternLines.length === 0) {
      problems.push(`that text is nowhere in ${file}`);
    } else if (patternLines.length > 1) {
      problems.push(`${JSON.stringify(pattern)} is on ${patternLines.length} lines of ${file}; add an \`after\` anchor`);
    }
    return { line: patternLines.length === 1 ? patternLines[0] : -1, problems };
  }

  const anchors = anchorLines(lines, after);
  if (anchors.length === 0) {
    problems.push(`the anchor ${JSON.stringify(after)} is nowhere in ${file}`);
    return { line: -1, problems };
  }
  if (anchors.length > 1) {
    problems.push(`the anchor ${JSON.stringify(after)} is on ${anchors.length} lines of ${file}`);
    return { line: -1, problems };
  }

  const anchorIndex = anchors[0];
  const fromAnchor = patternLines.filter((i) => i >= anchorIndex);
  if (fromAnchor.length === 0) {
    problems.push(`nothing at or after ${JSON.stringify(after)} in ${file} contains ${JSON.stringify(pattern)}`);
    return { line: -1, problems };
  }
  const target = fromAnchor[0];
  if (target > blockEnd(lines, anchorIndex, file)) {
    problems.push(`${JSON.stringify(pattern)} is outside the block that ${JSON.stringify(after)} opens in ${file}`);
    return { line: -1, problems };
  }
  return { line: target, problems };
}

// A `file` value must name a repository file: relative, and staying inside the
// repository root. Returns a problem string, or undefined when the path is safe.
// The gate calls this before it reads the file, so a reference cannot reach
// outside the repository.
export function filePathProblem(root, file) {
  if (path.isAbsolute(file)) {
    return `the file is absolute, not relative to the repository: ${file}`;
  }
  const resolved = path.resolve(root, file);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return `the file resolves outside the repository: ${file}`;
  }
  return undefined;
}

// The pure resolver the gate calls: file text in, problems out.
export function resolveEntry(fileText, entry) {
  return locate(fileText, entry).problems;
}
