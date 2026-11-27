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
  | 'gridLayout'
  | 'gridSize'
  | 'volumeMeter'
  | 'needsDesktop'
  | 'playbackFailed'
  | 'addRow'
  | 'addCol'
  | 'removeRow'
  | 'removeCol'
  | 'bindKey'
  | 'clearBind'
  | 'pressKey'
  | 'scenes'
  | 'addScene'
  | 'removeScene'
  | 'sceneName'
  | 'renameScene'
  | 'bindScene'
  | 'pressCombo'
  | 'cycleHint'
  | 'sceneWidget'
  | 'sceneWidgetHint'
  | 'ambience'
  | 'ambienceDesc'
  | 'ambienceMaster'
  | 'addAmbience'
  | 'stopAmbience'
  | 'ambienceEmpty'
  | 'play'
  | 'stop'
  | 'importTitle'
  | 'clipName'
  | 'moveToMedia'
  | 'moveToMediaHint'
  | 'importConfirm'
  | 'cancel'
  | 'mediaFolder'
  | 'openMediaFolder'
  | 'chooseMediaFolder'
  | 'resetMediaFolder'
  | 'mediaFolderCustom'
  | 'mediaFolderDefault'
  | 'mediaFolderRequiredTitle'
  | 'mediaFolderRequiredBody'
  | 'profiles'
  | 'profilesHint'
  | 'profilesManageHint'
  | 'profilesEditor'
  | 'profilesEditorHint'
  | 'profileSelect'
  | 'activeProfile'
  | 'profileName'
  | 'profileNamePlaceholder'
  | 'saveProfile'
  | 'saveProfileAs'
  | 'newProfile'
  | 'loadProfile'
  | 'renameProfile'
  | 'deleteProfile'
  | 'confirmDelete'
  | 'profilesEmpty'
  | 'activeBadge'
  | 'pickColor'
  | 'pickPadColor'
  | 'pickSceneColor'
  | 'clearColor'
  | 'quitSaveTitle'
  | 'quitSaveMessageUpdate'
  | 'quitSaveMessageNew'
  | 'quitSaveDetailUpdate'
  | 'quitSaveDetailNew'
  | 'quitSaveUpdate'
  | 'quitSaveAs'
  | 'quitDontSave'
  | 'quitSaveAsPrompt'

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
    editHint: 'Click a pad to assign audio · use ⌨ to bind a key or combo (Ctrl/Alt/Shift)',
    stopAll: 'Stop SFX',
    master: 'Master',
    emptyPad: 'Empty',
    assignAudio: 'Assign audio',
    padVolume: 'Vol',
    clearPad: 'Clear',
    errorDismiss: 'Dismiss',
    gridLayout: 'Grid layout',
    gridSize: 'Current size',
    volumeMeter: 'Clip level',
    needsDesktop: 'File import requires the desktop app',
    playbackFailed: 'Could not play that clip — try re-adding the file',
    addRow: 'Add row',
    addCol: 'Add column',
    removeRow: 'Remove row',
    removeCol: 'Remove column',
    bindKey: 'Bind key',
    clearBind: 'Unbind',
    pressKey: 'Press a key or combo…',
    scenes: 'Scenes',
    addScene: 'Add scene',
    removeScene: 'Remove scene',
    sceneName: 'Scene name',
    renameScene: 'Rename scene',
    bindScene: 'Bind key',
    pressCombo: 'Press combo…',
    cycleHint: 'Cycles scenes first → last',
    sceneWidget: 'Always-on-top scene widget',
    sceneWidgetHint: 'Shows the active scene and mini pads in a floating window (collapse with the arrow).',
    ambience: 'Ambience',
    ambienceDesc: 'Long looping ambience clips for roleplay atmosphere (forest, tavern, rain…).',
    ambienceMaster: 'Ambience',
    addAmbience: 'Add loop',
    stopAmbience: 'Stop ambience',
    ambienceEmpty: 'No ambience loops yet. Add a long audio file to layer under your SFX.',
    play: 'Play',
    stop: 'Stop',
    importTitle: 'Import clip',
    clipName: 'Button / clip name',
    moveToMedia: 'Move file into the app media folder',
    moveToMediaHint: 'If unchecked, the file is copied and the original stays where it is.',
    importConfirm: 'Import',
    cancel: 'Cancel',
    mediaFolder: 'Media folder',
    openMediaFolder: 'Open folder',
    chooseMediaFolder: 'Choose folder…',
    resetMediaFolder: 'Use default',
    mediaFolderCustom: 'Using a custom media folder.',
    mediaFolderDefault: 'Using the default media folder next to the app.',
    mediaFolderRequiredTitle: 'Choose a media folder',
    mediaFolderRequiredBody:
      'Before importing audio, choose a folder where EZ Soundboard should store clips and profiles.',
    profiles: 'Profiles',
    profilesHint: 'Save board layouts for different DnD scenarios.',
    profilesManageHint: 'Save and load from the toolbar. Edit names or remove profiles here.',
    profilesEditor: 'Profile editor',
    profilesEditorHint: 'Rename or remove saved profiles. Load and save from the toolbar.',
    profileSelect: 'Select profile…',
    activeProfile: 'Active',
    profileName: 'Profile name',
    profileNamePlaceholder: 'Tavern night',
    saveProfile: 'Save',
    saveProfileAs: 'Save as new',
    newProfile: 'New profile',
    loadProfile: 'Load',
    renameProfile: 'Rename',
    deleteProfile: 'Remove',
    confirmDelete: 'Confirm remove',
    profilesEmpty: 'No saved profiles yet.',
    activeBadge: 'Active',
    pickColor: 'Color',
    pickPadColor: 'Pad color',
    pickSceneColor: 'Scene color',
    clearColor: 'None',
    quitSaveTitle: 'Save profile?',
    quitSaveMessageUpdate: 'Update profile “{name}” before quitting?',
    quitSaveMessageNew: 'Save this board as a profile before quitting?',
    quitSaveDetailUpdate: 'Your board autosaves, but the named profile is only updated when you choose Update.',
    quitSaveDetailNew: 'Board autosave keeps your session, but a named profile lets you reload this layout later.',
    quitSaveUpdate: 'Update',
    quitSaveAs: 'Save as…',
    quitDontSave: "Don't save",
    quitSaveAsPrompt: 'Profile name:',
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
    editHint: 'Klicka på en knapp för ljud · använd ⌨ för tangent eller kombination (Ctrl/Alt/Shift)',
    stopAll: 'Stoppa SFX',
    master: 'Master',
    emptyPad: 'Tom',
    assignAudio: 'Välj ljud',
    padVolume: 'Vol',
    clearPad: 'Rensa',
    errorDismiss: 'Stäng',
    gridLayout: 'Rutnätslayout',
    gridSize: 'Nuvarande storlek',
    volumeMeter: 'Klippnivå',
    needsDesktop: 'Filimport kräver skrivbordsappen',
    playbackFailed: 'Kunde inte spela klippet — prova att lägga till filen igen',
    addRow: 'Lägg till rad',
    addCol: 'Lägg till kolumn',
    removeRow: 'Ta bort rad',
    removeCol: 'Ta bort kolumn',
    bindKey: 'Bind tangent',
    clearBind: 'Ta bort bindning',
    pressKey: 'Tryck en tangent eller kombination…',
    scenes: 'Scener',
    addScene: 'Lägg till scen',
    removeScene: 'Ta bort scen',
    sceneName: 'Scennamn',
    renameScene: 'Byt namn på scen',
    bindScene: 'Bind tangent',
    pressCombo: 'Tryck kombination…',
    cycleHint: 'Cyklar scener första → sista',
    sceneWidget: 'Scenwidget alltid överst',
    sceneWidgetHint: 'Visar aktiv scen och miniknappar i ett flytande fönster (fäll ihop med pilen).',
    ambience: 'Atmosfär',
    ambienceDesc: 'Långa loopar för stämning (skog, taverna, regn…).',
    ambienceMaster: 'Atmosfär',
    addAmbience: 'Lägg till loop',
    stopAmbience: 'Stoppa atmosfär',
    ambienceEmpty: 'Inga atmosfärloopar ännu. Lägg till en lång ljudfil under dina ljudeffekter.',
    play: 'Spela',
    stop: 'Stoppa',
    importTitle: 'Importera klipp',
    clipName: 'Knapp- / klippnamn',
    moveToMedia: 'Flytta filen till appens mediamapp',
    moveToMediaHint: 'Om avmarkerad kopieras filen och originalet lämnas kvar.',
    importConfirm: 'Importera',
    cancel: 'Avbryt',
    mediaFolder: 'Mediamapp',
    openMediaFolder: 'Öppna mapp',
    chooseMediaFolder: 'Välj mapp…',
    resetMediaFolder: 'Använd standard',
    mediaFolderCustom: 'Använder en anpassad mediamapp.',
    mediaFolderDefault: 'Använder standardmappen bredvid appen.',
    mediaFolderRequiredTitle: 'Välj en mediamapp',
    mediaFolderRequiredBody:
      'Innan du importerar ljud behöver du välja en mapp där EZ Soundboard sparar klipp och profiler.',
    profiles: 'Profiler',
    profilesHint: 'Spara layouter för olika DnD-scenarion.',
    profilesManageHint: 'Spara och ladda från verktygsfältet. Byt namn eller ta bort profiler här.',
    profilesEditor: 'Profilredigerare',
    profilesEditorHint: 'Byt namn på eller ta bort sparade profiler. Ladda och spara från verktygsfältet.',
    profileSelect: 'Välj profil…',
    activeProfile: 'Aktiv',
    profileName: 'Profilnamn',
    profileNamePlaceholder: 'Taverna',
    saveProfile: 'Spara',
    saveProfileAs: 'Spara som ny',
    newProfile: 'Ny profil',
    loadProfile: 'Ladda',
    renameProfile: 'Byt namn',
    deleteProfile: 'Ta bort',
    confirmDelete: 'Bekräfta borttagning',
    profilesEmpty: 'Inga sparade profiler ännu.',
    activeBadge: 'Aktiv',
    pickColor: 'Färg',
    pickPadColor: 'Knappfärg',
    pickSceneColor: 'Scenfärg',
    clearColor: 'Ingen',
    quitSaveTitle: 'Spara profil?',
    quitSaveMessageUpdate: 'Uppdatera profilen “{name}” innan du avslutar?',
    quitSaveMessageNew: 'Spara den här layouten som en profil innan du avslutar?',
    quitSaveDetailUpdate: 'Brädan autosparas, men den namngivna profilen uppdateras bara om du väljer Uppdatera.',
    quitSaveDetailNew: 'Autosparning behåller sessionen, men en namngiven profil låter dig ladda layouten igen senare.',
    quitSaveUpdate: 'Uppdatera',
    quitSaveAs: 'Spara som…',
    quitDontSave: 'Spara inte',
    quitSaveAsPrompt: 'Profilnamn:',
  },
}
