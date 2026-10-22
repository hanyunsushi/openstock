import fs from 'node:fs';

if (!fs.existsSync('agent.md')) {
    throw new Error('Local agent.md authority link is required to export project documentation.');
}
const source = fs.readFileSync('agent.md', 'utf8');
const content = source.replace(/\[LLM Wiki Index\]\([^)]*\/\.llm-wiki\/_index\.md\)/g, '[LLM Wiki Index](../.llm-wiki/_index.md)')
    .replace(/\]\(\.llm-wiki\//g, '](../.llm-wiki/');
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/project-context.md', '<!-- Read-only export from local agent.md; edit canonical authority then npm run docs:sync. -->' + String.fromCharCode(10) + content);
console.log('Exported docs/project-context.md from local authority.');
