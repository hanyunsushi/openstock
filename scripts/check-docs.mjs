import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pages = [];
function walk(dir) {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, item.name);
        if (item.isDirectory()) walk(file);
        else if (file.endsWith('.md')) pages.push(file);
    }
}
walk('.llm-wiki');
walk('docs');
const errors = [];
let links = 0;
for (const file of pages) {
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes('/Users/hinaw/Documents/Codex/2026-10-12/o-p/work/OpenStock')) errors.push(file + ': stale project root');
    for (const match of content.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
        const target = match[1].split('#')[0];
        if (!target || /^(?:[a-z]+:|\/)/i.test(target)) continue;
        links++;
        const resolved = path.resolve(path.dirname(file), decodeURIComponent(target));
        if (!resolved.startsWith(root + path.sep) || !fs.existsSync(resolved)) errors.push(file + ': broken link ' + target);
    }
    if (file.startsWith('.llm-wiki')) {
        const sources = content.match(/^sources:\n((?:  - .+\n)+)/m)?.[1] ?? '';
        for (const match of sources.matchAll(/^  - (.+)$/gm)) {
            if (!fs.existsSync(match[1].trim())) errors.push(file + ': missing source ' + match[1]);
        }
    }
}
const index = fs.readFileSync('.llm-wiki/_index.md', 'utf8');
for (const file of pages.filter((p) => p.startsWith('.llm-wiki') && !path.basename(p).startsWith('_'))) {
    if (!index.includes(file.slice('.llm-wiki/'.length))) errors.push(file + ': absent from index');
}
if (errors.length) throw new Error(errors.join(String.fromCharCode(10)));
console.log('Documentation checks passed: ' + pages.length + ' pages, ' + links + ' internal links.');
