import type { MediaLibraryItem } from '../types/soundboard'

export const MEDIA_DRAG_MIME = 'application/x-ez-media-clip'
export const MEDIA_FOLDER_DRAG_MIME = 'application/x-ez-media-folder'

export function writeMediaDragData(dataTransfer: DataTransfer, item: MediaLibraryItem): void {
  const payload = JSON.stringify(item)
  dataTransfer.setData(MEDIA_DRAG_MIME, payload)
  dataTransfer.setData('text/plain', item.name)
  dataTransfer.effectAllowed = 'copyMove'
}

export function writeFolderDragData(dataTransfer: DataTransfer, relativePath: string, name: string): void {
  dataTransfer.setData(MEDIA_FOLDER_DRAG_MIME, JSON.stringify({ relativePath, name }))
  dataTransfer.setData('text/plain', name)
  dataTransfer.effectAllowed = 'move'
}

export function readMediaDragData(dataTransfer: DataTransfer): MediaLibraryItem | null {
  const raw = dataTransfer.getData(MEDIA_DRAG_MIME)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<MediaLibraryItem>
    if (
      typeof parsed.name !== 'string' ||
      typeof parsed.filePath !== 'string' ||
      typeof parsed.fileUrl !== 'string'
    ) {
      return null
    }
    return {
      name: parsed.name,
      fileName: typeof parsed.fileName === 'string' ? parsed.fileName : parsed.name,
      filePath: parsed.filePath,
      fileUrl: parsed.fileUrl,
      relativePath: typeof parsed.relativePath === 'string' ? parsed.relativePath : undefined,
    }
  } catch {
    return null
  }
}

export function readFolderDragData(
  dataTransfer: DataTransfer,
): { relativePath: string; name: string } | null {
  const raw = dataTransfer.getData(MEDIA_FOLDER_DRAG_MIME)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as { relativePath?: string; name?: string }
    if (typeof parsed.relativePath !== 'string') return null
    return {
      relativePath: parsed.relativePath,
      name: typeof parsed.name === 'string' ? parsed.name : parsed.relativePath,
    }
  } catch {
    return null
  }
}

export function hasMediaLibraryDrag(dataTransfer: DataTransfer): boolean {
  const types = [...dataTransfer.types]
  return types.includes(MEDIA_DRAG_MIME) || types.includes(MEDIA_FOLDER_DRAG_MIME)
}
