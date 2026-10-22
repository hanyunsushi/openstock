import postcss from 'postcss'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

export function scopeMicrofrontendCss(css, project) {
  const root = postcss.parse(css)
  const rules = []
  root.walkRules(rule => rules.push(rule))
  for (const rule of rules) {
    if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) continue
    rule.selectors = rule.selectors.map(selector => selector
      .replace(/(^|[\s>+~,(])(?::root|html|body|#app)(?=[\s.#:[>+~),]|$)/g, '$1:scope')
      .replace(/:scope\s+:scope/g, ':scope'))
  }
  const scope = postcss.atRule({ name: 'scope', params: `(.console-${project}-surface)` })
  const output = postcss.root()
  for (const node of [...root.nodes]) {
    if (node.type === 'atrule' && /^(font-face|charset|import)$/i.test(node.name)) output.append(node)
    else scope.append(node)
  }
  output.append(scope)
  return output.toString()
}

/** @returns {import('vite').Plugin} */
export function microfrontendCssScopePlugin(project) {
  return {
    name: `microfrontend-css-scope-${project}`,
    apply: 'build',
    enforce: 'post',
    async writeBundle(options) {
      if (!options.dir) return
      for (const filename of await readdir(options.dir, { recursive: true })) {
        if (!filename.endsWith('.css')) continue
        const file = path.join(options.dir, filename)
        const css = await readFile(file, 'utf8')
        if (!css.includes(`@scope (.console-${project}-surface)`)) await writeFile(file, scopeMicrofrontendCss(css, project))
      }
    },
  }
}
