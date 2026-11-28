#!/usr/bin/env node
/** Remove build junk from discord-relay/node_modules before packaging. */
import { rmSync, existsSync, readdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const nm = join(root, 'discord-relay', 'node_modules')
if (!existsSync(nm)) {
  console.log('prune-relay: no discord-relay/node_modules — skip')
  process.exit(0)
}

function walk(dir, hits = []) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return hits
  }
  for (const ent of entries) {
    const full = join(dir, ent.name)
    if (ent.isDirectory()) {
      if (ent.name === '.cache' || ent.name.startsWith('build-tmp')) {
        hits.push(full)
        continue
      }
      walk(full, hits)
    } else if (/\.(pdb|obj|iobj|ipdb|lib|exp)$/i.test(ent.name)) {
      hits.push(full)
    }
  }
  return hits
}

const targets = walk(nm)
for (const target of targets) {
  rmSync(target, { recursive: true, force: true })
}
console.log(`prune-relay: removed ${targets.length} paths`)
