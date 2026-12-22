/**
 * Overlay drift check — compares the Creator-mode preset override against the
 * shipped cordis preset declaration of a DeepSeek Harness checkout.
 *
 * Usage: node tools/verify-template.mjs [path-to-checkout]
 * (default: ../reference/worktree/0.3.0-rc.4). Exits non-zero on drift so it can
 * run before shipping a plugin update; on drift, rebuild
 * presets/creator-cordis.patch.yml from the newer checkout's
 * packages/bundle/web-app/presets/cordis.patch.yml, keeping exactly two
 * deltas: the persona suffix and the inserted tool-registry-ptc row.
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const checkout = process.argv[2] ?? resolve(import.meta.dirname, '..', '..', 'reference', 'worktree', '0.3.0-rc.4')
const shippedPath = resolve(checkout, 'packages/bundle/web-app/presets/cordis.patch.yml')
const overlayPath = resolve(import.meta.dirname, '..', 'presets', 'creator-cordis.patch.yml')
const require = createRequire(resolve(checkout, 'package.json'))
let load
try { load = require('js-yaml') } catch { load = null }
if (load === null) {
  try { load = createRequire(process.cwd() + '/package.json')('js-yaml') } catch { load = (await import('js-yaml')).default }
}

// Parse expressions as data; comparison must neither execute nor erase them.
const schema = load.DEFAULT_SCHEMA.extend(new load.Type('tag:yaml.org,2002:js', {
  kind: 'scalar',
  construct: expression => ({ $js: expression }),
}))
const parse = path => load.load(readFileSync(path, 'utf8'), { schema })

const shipped = parse(shippedPath)[0].insert[0]
const overlay = parse(overlayPath)[0]
const shippedRows = shipped.config.plugins
const overlayRows = overlay.config.plugins
const { plugins: _shipped, ...expectedConfig } = shipped.config
const { plugins: _overlay, ...actualConfig } = overlay.config
if (overlay.id !== shipped.id || JSON.stringify(expectedConfig) !== JSON.stringify(actualConfig)
    || !overlayRows.find(row => row.id === 'persona')?.config?.suffix?.trim()) {
  console.error('mode-mod overlay drift: check Creator identity, order, configuration and persona suffix')
  process.exit(1)
}

const registryId = 'tool-registry-ptc'
const registryName = '@deepseek-ai/dsh-tool-registry-ptc'
const registries = overlayRows.filter(row => row.id === registryId || row.name === registryName)
if (registries.length !== 1 || registries[0].id !== registryId || registries[0].name !== registryName
    || (registries[0].disabled !== undefined && registries[0].disabled !== false)
    || Object.keys(registries[0]).some(key => !['id', 'name', 'disabled'].includes(key))) {
  console.error('mode-mod overlay must contain exactly one enabled native PTC registry with no extra configuration')
  process.exit(1)
}

/** Only the persona suffix and the checked PTC insertion may differ. */
const normalize = rows => JSON.stringify(rows
  .filter(row => row.id !== registryId)
  .map(row => {
    if (row.id !== 'persona' || row.config === undefined) return row
    const config = { ...row.config }
    delete config.suffix
    return { ...row, config }
  }))

const expected = normalize(shippedRows)
const actual = normalize(overlayRows)
if (expected !== actual) {
  console.error('mode-mod overlay drift: creator rows no longer match ' + shippedPath)
  console.error('Rebuild presets/creator-cordis.patch.yml from this checkout, keeping only the persona suffix and tool-registry-ptc deltas.')
  process.exit(1)
}
console.log('overlay ok: ' + overlayRows.length + ' rows match (persona suffix + tool-registry-ptc deltas excluded)')
