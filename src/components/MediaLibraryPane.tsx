import { useMemo, useState, type DragEvent } from 'react'
import { useI18n } from '../i18n/I18nContext'
import {
  hasMediaLibraryDrag,
  MEDIA_DRAG_MIME,
  MEDIA_FOLDER_DRAG_MIME,
  writeFolderDragData,
  writeMediaDragData,
} from '../lib/mediaDrag'
import type { MediaLibraryItem, MediaTreeNode } from '../types/soundboard'

interface MediaLibraryPaneProps {
  tree: MediaTreeNode[]
  loading?: boolean
  onRefresh: () => void
  onOpenFolder: () => void
  onCreateFolder: (parentRelativePath: string, name: string) => Promise<void> | void
  onDeleteEntry: (relativePath: string) => Promise<void> | void
  onMoveEntry: (fromRelativePath: string, toFolderRelativePath: string) => Promise<void> | void
}

function filterTree(nodes: MediaTreeNode[], query: string): MediaTreeNode[] {
  if (!query) return nodes
  const out: MediaTreeNode[] = []
  for (const node of nodes) {
    if (node.type === 'file') {
      if (
        node.name.toLowerCase().includes(query) ||
        node.fileName.toLowerCase().includes(query)
      ) {
        out.push(node)
      }
      continue
    }
    const children = filterTree(node.children, query)
    if (node.name.toLowerCase().includes(query) || children.length) {
      out.push({ ...node, children })
    }
  }
  return out
}

function TreeNodeRow({
  node,
  depth,
  expanded,
  selectedPath,
  filterActive,
  onToggle,
  onSelect,
  onMoveToFolder,
}: {
  node: MediaTreeNode
  depth: number
  expanded: Set<string>
  selectedPath: string | null
  filterActive: boolean
  onToggle: (path: string) => void
  onSelect: (path: string) => void
  onMoveToFolder: (fromRelativePath: string, toFolderRelativePath: string) => void
}) {
  const isFolder = node.type === 'folder'
  const pathKey = node.relativePath
  const open = filterActive || expanded.has(pathKey)
  const selected = selectedPath === pathKey
  const [dropArmed, setDropArmed] = useState(false)

  function handleDragOver(event: DragEvent<HTMLElement>) {
    if (!isFolder || !hasMediaLibraryDrag(event.dataTransfer)) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'move'
    setDropArmed(true)
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    if (!isFolder) return
    event.preventDefault()
    event.stopPropagation()
    setDropArmed(false)
    const folderRaw = event.dataTransfer.getData(MEDIA_FOLDER_DRAG_MIME)
    const fileRaw = event.dataTransfer.getData(MEDIA_DRAG_MIME)
    try {
      if (folderRaw) {
        const parsed = JSON.parse(folderRaw) as { relativePath?: string }
        if (parsed.relativePath && parsed.relativePath !== pathKey) {
          onMoveToFolder(parsed.relativePath, pathKey)
        }
        return
      }
      if (fileRaw) {
        const parsed = JSON.parse(fileRaw) as Partial<MediaLibraryItem>
        if (parsed.relativePath) onMoveToFolder(parsed.relativePath, pathKey)
      }
    } catch {
      // ignore
    }
  }

  return (
    <li>
      <div
        className={[
          'media-tree__row',
          selected ? 'media-tree__row--selected' : '',
          dropArmed ? 'media-tree__row--drop' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ paddingLeft: `${0.35 + depth * 0.85}rem` }}
        onClick={() => onSelect(pathKey)}
        onDragOver={handleDragOver}
        onDragLeave={() => setDropArmed(false)}
        onDrop={handleDrop}
      >
        {isFolder ? (
          <button
            type="button"
            className="media-tree__twist"
            aria-label={open ? 'Collapse' : 'Expand'}
            onClick={(e) => {
              e.stopPropagation()
              onSelect(pathKey)
              onToggle(pathKey)
            }}
          >
            {open ? '▾' : '▸'}
          </button>
        ) : (
          <span className="media-tree__twist-spacer" />
        )}

        {isFolder ? (
          <button
            type="button"
            className="media-tree__label media-tree__label--folder"
            draggable
            title={node.relativePath}
            onDragStart={(e) => {
              writeFolderDragData(e.dataTransfer, node.relativePath, node.name)
              e.stopPropagation()
            }}
            onClick={(e) => {
              e.stopPropagation()
              onSelect(pathKey)
              onToggle(pathKey)
            }}
          >
            <span
              className={`media-tree__icon media-tree__icon--folder${open ? ' media-tree__icon--open' : ''}`}
              aria-hidden
            />
            <span className="media-tree__name">{node.name}</span>
          </button>
        ) : (
          <button
            type="button"
            className="media-tree__label media-tree__label--file"
            draggable
            title={node.fileName}
            onDragStart={(e) => {
              writeMediaDragData(e.dataTransfer, {
                name: node.name,
                fileName: node.fileName,
                filePath: node.filePath,
                fileUrl: node.fileUrl,
                relativePath: node.relativePath,
              })
              e.stopPropagation()
            }}
            onClick={(e) => {
              e.stopPropagation()
              onSelect(pathKey)
            }}
          >
            <span className="media-tree__icon media-tree__icon--file" aria-hidden />
            <span className="media-tree__name">{node.name}</span>
          </button>
        )}
      </div>

      {isFolder && open && node.children.length ? (
        <ul className="media-tree__children">
          {node.children.map((child) => (
            <TreeNodeRow
              key={child.relativePath}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              selectedPath={selectedPath}
              filterActive={filterActive}
              onToggle={onToggle}
              onSelect={onSelect}
              onMoveToFolder={onMoveToFolder}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function MediaLibraryPane({
  tree,
  loading = false,
  onRefresh,
  onOpenFolder,
  onCreateFolder,
  onDeleteEntry,
  onMoveEntry,
}: MediaLibraryPaneProps) {
  const { t } = useI18n()
  const [filter, setFilter] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [rootDrop, setRootDrop] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  const query = filter.trim().toLowerCase()
  const visible = useMemo(() => filterTree(tree, query), [tree, query])
  const filterActive = Boolean(query)

  const selectedIsFolder = useMemo(() => {
    if (selectedPath == null) return true // root
    function walk(nodes: MediaTreeNode[]): boolean | null {
      for (const node of nodes) {
        if (node.relativePath === selectedPath) return node.type === 'folder'
        if (node.type === 'folder') {
          const hit = walk(node.children)
          if (hit != null) return hit
        }
      }
      return null
    }
    return walk(tree) === true
  }, [selectedPath, tree])

  function toggleExpanded(path: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  function startNewFolder() {
    setCreating(true)
    setNewFolderName(t('mediaLibraryNewFolderDefault'))
  }

  async function commitNewFolder() {
    const name = newFolderName.trim()
    if (!name) {
      setCreating(false)
      return
    }
    const parent =
      selectedPath && selectedIsFolder ? selectedPath : selectedPath ? parentOf(selectedPath) : ''
    await onCreateFolder(parent, name)
    if (parent) {
      setExpanded((prev) => new Set(prev).add(parent))
    }
    setCreating(false)
    setNewFolderName('')
  }

  async function handleDelete() {
    if (!selectedPath) return
    const message = t('mediaLibraryDeleteConfirm').replace('{name}', selectedPath)
    const ok = window.ezApi?.confirmDialog
      ? await window.ezApi.confirmDialog({ title: t('mediaLibraryDelete'), message })
      : true
    if (!ok) return
    await onDeleteEntry(selectedPath)
    setSelectedPath(null)
  }

  function parentOf(rel: string): string {
    const parts = rel.split('/')
    parts.pop()
    return parts.join('/')
  }

  function handleRootDragOver(event: DragEvent<HTMLElement>) {
    if (!hasMediaLibraryDrag(event.dataTransfer)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setRootDrop(true)
  }

  function handleRootDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    setRootDrop(false)
    const folderRaw = event.dataTransfer.getData(MEDIA_FOLDER_DRAG_MIME)
    const fileRaw = event.dataTransfer.getData(MEDIA_DRAG_MIME)
    try {
      if (folderRaw) {
        const parsed = JSON.parse(folderRaw) as { relativePath?: string }
        if (parsed.relativePath) void onMoveEntry(parsed.relativePath, '')
        return
      }
      if (fileRaw) {
        const parsed = JSON.parse(fileRaw) as Partial<MediaLibraryItem>
        if (parsed.relativePath) void onMoveEntry(parsed.relativePath, '')
      }
    } catch {
      // ignore
    }
  }

  return (
    <aside className="media-library" aria-label={t('mediaLibrary')}>
      <header className="media-library__header">
        <div>
          <h2>{t('mediaLibrary')}</h2>
          <p className="modal__meta">{t('mediaLibraryHint')}</p>
        </div>
        <div className="media-library__actions">
          <button type="button" onClick={startNewFolder} title={t('mediaLibraryNewFolder')}>
            {t('mediaLibraryNewFolder')}
          </button>
          <button
            type="button"
            disabled={!selectedPath}
            onClick={() => void handleDelete()}
            title={t('mediaLibraryDelete')}
          >
            {t('mediaLibraryDelete')}
          </button>
          <button type="button" onClick={onRefresh} disabled={loading} title={t('mediaLibraryRefresh')}>
            {t('mediaLibraryRefresh')}
          </button>
          <button type="button" onClick={onOpenFolder} title={t('openMediaFolder')}>
            {t('openMediaFolder')}
          </button>
        </div>
        {creating ? (
          <div className="media-library__create">
            <input
              type="text"
              value={newFolderName}
              autoFocus
              aria-label={t('mediaLibraryNewFolderPrompt')}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void commitNewFolder()
                }
                if (e.key === 'Escape') {
                  e.preventDefault()
                  setCreating(false)
                }
              }}
            />
            <button type="button" onClick={() => void commitNewFolder()}>
              {t('mediaLibraryNewFolder')}
            </button>
            <button type="button" onClick={() => setCreating(false)}>
              {t('cancel')}
            </button>
          </div>
        ) : null}
      </header>

      <label className="media-library__filter">
        <span className="sr-only">{t('mediaLibraryFilter')}</span>
        <input
          type="search"
          value={filter}
          placeholder={t('mediaLibraryFilter')}
          onChange={(e) => setFilter(e.target.value)}
        />
      </label>

      <div
        className={`media-tree ${rootDrop ? 'media-tree--drop' : ''}`}
        onDragOver={handleRootDragOver}
        onDragLeave={() => setRootDrop(false)}
        onDrop={handleRootDrop}
      >
        <button
          type="button"
          className={`media-tree__root ${selectedPath == null ? 'media-tree__root--selected' : ''}`}
          onClick={() => setSelectedPath(null)}
        >
          <span className="media-tree__icon media-tree__icon--folder media-tree__icon--open" aria-hidden />
          <span>/ {t('mediaLibraryRoot')}</span>
        </button>

        <ul className="media-tree__list" role="tree">
          {loading && !tree.length ? (
            <li className="media-library__empty">{t('loading')}</li>
          ) : null}
          {!loading && !visible.length ? (
            <li className="media-library__empty">{t('mediaLibraryEmpty')}</li>
          ) : null}
          {visible.map((node) => (
            <TreeNodeRow
              key={node.relativePath}
              node={node}
              depth={0}
              expanded={expanded}
              selectedPath={selectedPath}
              filterActive={filterActive}
              onToggle={toggleExpanded}
              onSelect={setSelectedPath}
              onMoveToFolder={(from, to) => void onMoveEntry(from, to)}
            />
          ))}
        </ul>
      </div>
    </aside>
  )
}
