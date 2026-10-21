import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const files = [];
function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(file);
        else if (file.endsWith('.tsx')) files.push(file);
    }
}
walk('app');
walk('components');
const gaps = [], locators = [];
for (const file of files) {
    const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function visit(node) {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
            const tag = node.tagName.getText(source);
            const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
            const testId = attrs.find((a) => a.name.getText(source) === 'data-testid');
            const location = { file, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, tag };
            if (testId) locators.push({ ...location, value: testId.initializer?.getText(source) });
            if (['button', 'input', 'select', 'textarea', 'Link'].includes(tag)
                || (tag === 'a' && attrs.some((a) => a.name.getText(source) === 'href'))
                || attrs.some((a) => a.name.getText(source) === 'onClick')) {
                if (!testId) gaps.push(location);
            }
        }
        ts.forEachChild(node, visit);
    }
    visit(source);
}
const output = '.frontend-index';
fs.mkdirSync(output, { recursive: true });
const write = (name, data) => fs.writeFileSync(path.join(output, `${name}.json`), JSON.stringify(data, null, 2) + '\n');
write('route-map', files.filter((f) => /\/page\.tsx$/.test(f)));
write('component-map', files.filter((f) => f.startsWith('components/')));
write('locator-map', locators);
write('locator-gaps', gaps);
console.log(`Frontend index: ${files.length} files, ${locators.length} locators, ${gaps.length} existing gaps`);
// Guard the provider-related controls modified by this deployment.
for (const file of ['components/PulseTile.tsx', 'components/stocks/StockHeader.tsx']) {
    if (gaps.some((gap) => gap.file === file)) throw new Error(`Missing locator in changed control: ${file}`);
}
