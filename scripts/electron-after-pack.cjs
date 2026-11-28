/**
 * electron-builder skips gitignored paths (including node_modules) in extraResources.
 * Copy the full discord-relay tree (with production node_modules) after pack.
 */
const fs = require('fs')
const path = require('path')

/**
 * @param {import('electron-builder').AfterPackContext} context
 */
exports.default = async function afterPack(context) {
  const projectDir = context.packager.projectDir
  const src = path.join(projectDir, 'discord-relay')
  const dest = path.join(context.appOutDir, 'resources', 'discord-relay')

  if (!fs.existsSync(path.join(src, 'src', 'index.js'))) {
    throw new Error(`afterPack: missing relay entry at ${src}`)
  }
  if (!fs.existsSync(path.join(src, 'node_modules'))) {
    throw new Error(
      `afterPack: discord-relay/node_modules missing — run npm run build:relay first`,
    )
  }

  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.rmSync(dest, { recursive: true, force: true })
  fs.cpSync(src, dest, {
    recursive: true,
    filter: (filePath) => {
      const base = path.basename(filePath)
      if (base === '.env' || base.startsWith('.env.')) return false
      if (base.endsWith('.md')) return false
      if (base.startsWith('build-tmp')) return false
      if (/\.(pdb|obj|iobj|ipdb)$/i.test(base)) return false
      return true
    },
  })

  const opus = path.join(dest, 'node_modules', '@discordjs', 'opus')
  if (!fs.existsSync(opus)) {
    throw new Error(`afterPack: @discordjs/opus missing under ${dest}`)
  }

  console.log(`afterPack: copied discord-relay → ${dest}`)
}
