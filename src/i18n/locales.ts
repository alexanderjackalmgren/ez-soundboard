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
  | 'gridSize'
  | 'volumeMeter'
  | 'needsDesktop'
  | 'addRow'
  | 'addCol'
  | 'bindKey'
  | 'clearBind'
  | 'pressKey'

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
    editHint: 'Click a pad to assign audio · use ⌨ to bind a key',
    stopAll: 'Stop all',
    master: 'Master',
    emptyPad: 'Empty',
    assignAudio: 'Assign audio',
    padVolume: 'Vol',
    clearPad: 'Clear',
    errorDismiss: 'Dismiss',
    footer: 'Theme-agnostic · mouse or hotkey · per-clip volume',
    gridLayout: 'Grid layout',
    gridSize: 'Current size',
    volumeMeter: 'Clip level',
    needsDesktop: 'File import requires the desktop app',
    addRow: 'Add row',
    addCol: 'Add column',
    bindKey: 'Bind key',
    clearBind: 'Unbind',
    pressKey: 'Press a key…',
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
    editHint: 'Klicka på en knapp för ljud · använd ⌨ för att binda tangent',
    stopAll: 'Stoppa alla',
    master: 'Master',
    emptyPad: 'Tom',
    assignAudio: 'Välj ljud',
    padVolume: 'Vol',
    clearPad: 'Rensa',
    errorDismiss: 'Stäng',
    footer: 'Temaneutral · mus eller snabbknapp · volym per klipp',
    gridLayout: 'Rutnätslayout',
    gridSize: 'Nuvarande storlek',
    volumeMeter: 'Klippnivå',
    needsDesktop: 'Filimport kräver skrivbordsappen',
    addRow: 'Lägg till rad',
    addCol: 'Lägg till kolumn',
    bindKey: 'Bind tangent',
    clearBind: 'Ta bort bindning',
    pressKey: 'Tryck en tangent…',
  },
}
