import type { MediaLibraryItem } from '../types/soundboard'

export const MEDIA_DRAG_MIME = 'application/x-ez-media-clip'

export function writeMediaDragData(dataTransfer: DataTransfer, item: MediaLibraryItem): void {
  const payload = JSON.stringify(item)
  dataTransfer.setData(MEDIA_DRAG_MIME, payload)
  dataTransfer.setData('text/plain', item.name)
  dataTransfer.effectAllowed = 'copy'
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
    }
  } catch {
    return null
  }
}
