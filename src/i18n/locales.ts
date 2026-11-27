export type Locale = 'en' | 'sv'

export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'sv', label: 'Svenska' },
]

export type MessageKey =
  | 'appName'
  | 'loading'
  | 'options'
  | 'optionsTitle'
  | 'language'
  | 'close'
  | 'edit'
  | 'editOn'
  | 'editOff'
  | 'editHint'
  | 'stopAll'
  | 'master'
  | 'emptyPad'
  | 'assignAudio'
  | 'padVolume'
  | 'clearPad'
  | 'errorDismiss'
  | 'footer'
  | 'gridLayout'
  | 'grid3x3'
  | 'volumeMeter'
  | 'needsDesktop'

export const messages: Record<Locale, Record<MessageKey, string>> = {
  en: {
    appName: 'EZ Soundboard',
    loading: 'Loading EZ Soundboard…',
    options: 'Options',
    optionsTitle: 'Options',
    language: 'Language',
    close: 'Close',
    edit: 'Edit',
    editOn: 'Editing',
    editOff: 'Edit',
    editHint: 'Click a pad to assign an audio file',
    stopAll: 'Stop all',
    master: 'Master',
    emptyPad: 'Empty',
    assignAudio: 'Assign audio',
    padVolume: 'Vol',
    clearPad: 'Clear',
    errorDismiss: 'Dismiss',
    footer: 'Theme-agnostic · mouse or numpad · per-clip volume',
    gridLayout: 'Grid layout',
    grid3x3: '3×3 (numpad)',
    volumeMeter: 'Clip level',
    needsDesktop: 'File import requires the desktop app',
  },
  sv: {
    appName: 'EZ Soundboard',
    loading: 'Laddar EZ Soundboard…',
    options: 'Inställningar',
    optionsTitle: 'Inställningar',
    language: 'Språk',
    close: 'Stäng',
    edit: 'Redigera',
    editOn: 'Redigerar',
    editOff: 'Redigera',
    editHint: 'Klicka på en knapp för att välja ljudfil',
    stopAll: 'Stoppa alla',
    master: 'Master',
    emptyPad: 'Tom',
    assignAudio: 'Välj ljud',
    padVolume: 'Vol',
    clearPad: 'Rensa',
    errorDismiss: 'Stäng',
    footer: 'Temaneutral · mus eller numeriskt tangentbord · volym per klipp',
    gridLayout: 'Rutnätslayout',
    grid3x3: '3×3 (numeriskt)',
    volumeMeter: 'Klippnivå',
    needsDesktop: 'Filimport kräver skrivbordsappen',
  },
}
