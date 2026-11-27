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
  | 'pause'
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
  | 'mediaLibrary'
  | 'mediaLibraryHint'
  | 'mediaLibraryFilter'
  | 'mediaLibraryRefresh'
  | 'mediaLibraryEmpty'
  | 'mediaLibraryRoot'
  | 'mediaLibraryNewFolder'
  | 'mediaLibraryNewFolderPrompt'
  | 'mediaLibraryNewFolderDefault'
  | 'mediaLibraryDelete'
  | 'mediaLibraryDeleteConfirm'
  | 'outputDevice'
  | 'outputDeviceDefault'
  | 'outputDeviceHint'
  | 'outputDeviceFallback'
  | 'padHoldHint'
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
  | 'randomizePadColors'
  | 'randomizePadColorsHint'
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
  | 'soundGrabber'
  | 'grabberTitle'
  | 'grabberHint'
  | 'grabberUrl'
  | 'grabberScan'
  | 'grabberScanningBtn'
  | 'grabberScanning'
  | 'grabberFound'
  | 'grabberNone'
  | 'grabberEmpty'
  | 'grabberBadUrl'
  | 'grabberScanFailed'
  | 'grabberPreviewFailed'
  | 'grabberPreviewVolume'
  | 'grabberQueueAll'
  | 'grabberClearQueue'
  | 'grabberQueueCount'
  | 'grabberQueueEmpty'
  | 'grabberDownload'
  | 'grabberDownloadingBtn'
  | 'grabberDownloading'
  | 'grabberDownloaded'
  | 'grabberDownloadFailed'
  | 'grabberYtdownLink'
  | 'grabberYoutubeTitle'
  | 'grabberYoutubeHint'
  | 'grabberYoutubeBtn'
  | 'grabberYtUrl'
  | 'grabberYtName'
  | 'grabberYtNamePlaceholder'
  | 'grabberYtDownload'
  | 'grabberYtDownloadingBtn'
  | 'grabberYtEnsuring'
  | 'grabberYtDownloading'
  | 'grabberYtFetchingTitle'
  | 'grabberYtExtracting'
  | 'grabberYtProgressWorking'
  | 'grabberYtEta'
  | 'grabberYtSaved'
  | 'grabberYtFailed'
  | 'grabberYtBadUrl'
  | 'grabberYtInstallFailed'
  | 'grabberYtdownFallback'
  | 'grabberStepFind'
  | 'grabberStepSave'
  | 'grabberResultsHint'
  | 'grabberOpenFolderFailed'
  | 'grabberSources'
  | 'grabberSourcesHint'
  | 'grabberUseSite'
  | 'grabberOpenSite'
  | 'grabberNoteFull'
  | 'grabberNotePreview'
  | 'grabberNoteSigned'
  | 'grabberNoteBrowse'
  | 'grabberBrowseSources'
  | 'grabberBrowseSourcesHint'
  | 'grabberQuery'
  | 'grabberQueryPlaceholder'
  | 'grabberQueryHint'
  | 'grabberSearchSite'
  | 'grabberNoSiteSearch'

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
    pause: 'Pause',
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
    mediaLibrary: 'Media library',
    mediaLibraryHint: 'Folders + clips. Drag clips onto pads, or onto folders to move them.',
    mediaLibraryFilter: 'Filter clips…',
    mediaLibraryRefresh: 'Refresh',
    mediaLibraryEmpty: 'No audio files in the media folder yet.',
    mediaLibraryRoot: 'media',
    mediaLibraryNewFolder: 'New folder',
    mediaLibraryNewFolderPrompt: 'Folder name:',
    mediaLibraryNewFolderDefault: 'New folder',
    mediaLibraryDelete: 'Delete',
    mediaLibraryDeleteConfirm: 'Delete “{name}” from the media folder? This cannot be undone.',
    outputDevice: 'Audio output',
    outputDeviceDefault: 'System default',
    outputDeviceHint: 'Route pad and ambience playback to a specific device (e.g. Voicemeeter).',
    outputDeviceFallback: 'Output',
    padHoldHint: 'Hold to keep triggering',
    profiles: 'Profiles',
    profilesHint: 'Save board layouts for different DnD scenarios.',
    profilesManageHint: 'Save and load from the toolbar. Edit names or remove profiles here.',
    profilesEditor: 'Profile editor',
    profilesEditorHint: 'Rename or remove saved profiles. Load and save from the toolbar.',
    profileSelect: 'Select profile…',
    activeProfile: 'Active',
    profileName: 'Profile name',
    profileNamePlaceholder: 'Profile 1',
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
    randomizePadColors: 'Randomize colors',
    randomizePadColorsHint: 'Give every pad in this scene a unique random color',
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
    soundGrabber: 'Sound Grabber',
    grabberTitle: 'Sound Grabber',
    grabberHint: 'Enter a phrase, then Search a site. Or paste any page URL below and scan it.',
    grabberStepFind: 'Find sounds',
    grabberStepSave: 'Preview, queue & save',
    grabberResultsHint: 'Check clips to queue, download them into your media folder, then import onto the board.',
    grabberSources: 'Scan these sites',
    grabberSourcesHint: 'Search fills the page URL and scans for audio. Open opens the site in your browser.',
    grabberUseSite: 'Use',
    grabberSearchSite: 'Search',
    grabberOpenSite: 'Open',
    grabberNoSiteSearch: 'no site search — opens the library home',
    grabberNoteFull: 'Direct MP3 downloads',
    grabberNotePreview: 'Preview-quality MP3s from listing pages',
    grabberNoteSigned: 'Signed links — download soon after scanning',
    grabberNoteBrowse: 'Browse in browser — grab files manually',
    grabberBrowseSources: 'Browse-only sites',
    grabberBrowseSourcesHint: 'Open in your browser, then drop files into the media folder.',
    grabberQuery: 'Search phrase',
    grabberQueryPlaceholder: 'door knock, vine boom, tavern…',
    grabberQueryHint: 'Applied to Search / Open for each site that supports search.',
    grabberUrl: 'Or paste a page URL',
    grabberScan: 'Scan page',
    grabberScanningBtn: 'Scanning…',
    grabberScanning: 'Loading page and looking for audio…',
    grabberFound: 'Found {count} audio clip(s).',
    grabberNone: 'No downloadable audio found on this page.',
    grabberEmpty: 'Search a site or scan a URL — matches show up here.',
    grabberBadUrl: 'Enter a full http:// or https:// URL.',
    grabberScanFailed: 'Could not scan that page.',
    grabberPreviewFailed: 'Preview failed — the host may block streaming.',
    grabberPreviewVolume: 'Preview volume',
    grabberQueueAll: 'Queue all',
    grabberClearQueue: 'Clear queue',
    grabberQueueCount: '{count} queued',
    grabberQueueEmpty: 'Queue at least one clip first.',
    grabberDownload: 'Download queued',
    grabberDownloadingBtn: 'Downloading…',
    grabberDownloading: 'Downloading {count} clip(s)…',
    grabberDownloaded: 'Saved {count} clip(s) to the media folder.',
    grabberDownloadFailed: 'Download failed.',
    grabberOpenFolderFailed: 'Could not open the media folder.',
    grabberYtdownLink: 'Open YTDown (external)…',
    grabberYoutubeTitle: 'YouTube / URL audio',
    grabberYoutubeHint:
      'Paste a YouTube (or other yt-dlp) link. EZ installs yt-dlp into the app folder on first use, then saves audio into your media folder.',
    grabberYoutubeBtn: 'Download from YouTube…',
    grabberYtUrl: 'Video / page URL',
    grabberYtName: 'Clip name (optional)',
    grabberYtNamePlaceholder: 'Leave blank to use the video title',
    grabberYtDownload: 'Download audio',
    grabberYtDownloadingBtn: 'Downloading…',
    grabberYtEnsuring: 'Checking / installing yt-dlp…',
    grabberYtDownloading: 'Downloading audio with yt-dlp…',
    grabberYtFetchingTitle: 'Fetching video title…',
    grabberYtExtracting: 'Extracting / converting audio…',
    grabberYtProgressWorking: 'yt-dlp is working…',
    grabberYtEta: 'ETA {eta}',
    grabberYtSaved: 'Saved “{name}” to the media folder.',
    grabberYtFailed: 'yt-dlp download failed.',
    grabberYtBadUrl: 'Enter a full http:// or https:// URL.',
    grabberYtInstallFailed: 'Could not install yt-dlp.',
    grabberYtdownFallback: 'Open YTDown…',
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
    pause: 'Paus',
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
    mediaLibrary: 'Mediebibliotek',
    mediaLibraryHint: 'Mappar + klipp. Dra klipp till pads, eller till mappar för att flytta dem.',
    mediaLibraryFilter: 'Filtrera klipp…',
    mediaLibraryRefresh: 'Uppdatera',
    mediaLibraryEmpty: 'Inga ljudfiler i mediamappen ännu.',
    mediaLibraryRoot: 'media',
    mediaLibraryNewFolder: 'Ny mapp',
    mediaLibraryNewFolderPrompt: 'Mappnamn:',
    mediaLibraryNewFolderDefault: 'Ny mapp',
    mediaLibraryDelete: 'Ta bort',
    mediaLibraryDeleteConfirm: 'Ta bort “{name}” från mediamappen? Detta går inte att ångra.',
    outputDevice: 'Ljudutgång',
    outputDeviceDefault: 'Systemets standard',
    outputDeviceHint: 'Skicka pad- och ambiensljud till en specifik enhet (t.ex. Voicemeeter).',
    outputDeviceFallback: 'Utgång',
    padHoldHint: 'Håll ned för att fortsätta trigga',
    profiles: 'Profiler',
    profilesHint: 'Spara layouter för olika DnD-scenarion.',
    profilesManageHint: 'Spara och ladda från verktygsfältet. Byt namn eller ta bort profiler här.',
    profilesEditor: 'Profilredigerare',
    profilesEditorHint: 'Byt namn på eller ta bort sparade profiler. Ladda och spara från verktygsfältet.',
    profileSelect: 'Välj profil…',
    activeProfile: 'Aktiv',
    profileName: 'Profilnamn',
    profileNamePlaceholder: 'Profil 1',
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
    randomizePadColors: 'Slumpa färger',
    randomizePadColorsHint: 'Ge varje knapp i den här scenen en unik slumpmässig färg',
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
    soundGrabber: 'Ljudhämtare',
    grabberTitle: 'Ljudhämtare',
    grabberHint: 'Skriv en fras och välj Sök på en webbplats. Eller klistra in en sid-URL nedan och skanna den.',
    grabberStepFind: 'Hitta ljud',
    grabberStepSave: 'Förhandslyssna, köa och spara',
    grabberResultsHint: 'Kryssa i klipp, ladda ner till mediamappen och importera sedan till brädet.',
    grabberSources: 'Skanna dessa webbplatser',
    grabberSourcesHint: 'Sök fyller sid-URL:en och skannar efter ljud. Öppna startar webbplatsen i webbläsaren.',
    grabberUseSite: 'Använd',
    grabberSearchSite: 'Sök',
    grabberOpenSite: 'Öppna',
    grabberNoSiteSearch: 'ingen sajtsökning — öppnar bibliotekets startsida',
    grabberNoteFull: 'Direkta MP3-nedladdningar',
    grabberNotePreview: 'Förhands-MP3:er från listningssidor',
    grabberNoteSigned: 'Signerade länkar — ladda ner snart efter skanning',
    grabberNoteBrowse: 'Öppna i webbläsaren — hämta filer manuellt',
    grabberBrowseSources: 'Endast bläddring',
    grabberBrowseSourcesHint: 'Öppna i webbläsaren och lägg sedan filerna i mediamappen.',
    grabberQuery: 'Sökfras',
    // Keep English — site search queries work poorly when localized.
    grabberQueryPlaceholder: 'door knock, vine boom, tavern…',
    grabberQueryHint: 'Används för Sök / Öppna på varje webbplats som stödjer sökning.',
    grabberUrl: 'Eller klistra in en sid-URL',
    grabberScan: 'Skanna sida',
    grabberScanningBtn: 'Skannar…',
    grabberScanning: 'Laddar sidan och letar efter ljud…',
    grabberFound: 'Hittade {count} ljudklipp.',
    grabberNone: 'Inget nedladdningsbart ljud hittades på sidan.',
    grabberEmpty: 'Sök en webbplats eller skanna en URL — träffar visas här.',
    grabberBadUrl: 'Ange en fullständig http://- eller https://-URL.',
    grabberScanFailed: 'Kunde inte skanna sidan.',
    grabberPreviewFailed: 'Förhandsvisning misslyckades — värden kan blockera streaming.',
    grabberPreviewVolume: 'Förhandsvolym',
    grabberQueueAll: 'Köa alla',
    grabberClearQueue: 'Töm kö',
    grabberQueueCount: '{count} i kö',
    grabberQueueEmpty: 'Köa minst ett klipp först.',
    grabberDownload: 'Ladda ner kö',
    grabberDownloadingBtn: 'Laddar ner…',
    grabberDownloading: 'Laddar ner {count} klipp…',
    grabberDownloaded: 'Sparade {count} klipp till mediamappen.',
    grabberDownloadFailed: 'Nedladdningen misslyckades.',
    grabberOpenFolderFailed: 'Kunde inte öppna mediamappen.',
    grabberYtdownLink: 'Öppna YTDown (extern)…',
    grabberYoutubeTitle: 'YouTube- / URL-ljud',
    grabberYoutubeHint:
      'Klistra in en YouTube-länk (eller annan yt-dlp-sida). EZ installerar yt-dlp i appmappen vid första användning och sparar ljudet i mediamappen.',
    grabberYoutubeBtn: 'Ladda ner från YouTube…',
    grabberYtUrl: 'Video- / sid-URL',
    grabberYtName: 'Klippnamn (valfritt)',
    grabberYtNamePlaceholder: 'Lämna tomt för att använda videotiteln',
    grabberYtDownload: 'Ladda ner ljud',
    grabberYtDownloadingBtn: 'Laddar ner…',
    grabberYtEnsuring: 'Kontrollerar / installerar yt-dlp…',
    grabberYtDownloading: 'Laddar ner ljud med yt-dlp…',
    grabberYtFetchingTitle: 'Hämtar videotitel…',
    grabberYtExtracting: 'Extraherar / konverterar ljud…',
    grabberYtProgressWorking: 'yt-dlp arbetar…',
    grabberYtEta: 'ETA {eta}',
    grabberYtSaved: 'Sparade “{name}” till mediamappen.',
    grabberYtFailed: 'yt-dlp-nedladdningen misslyckades.',
    grabberYtBadUrl: 'Ange en fullständig http://- eller https://-URL.',
    grabberYtInstallFailed: 'Kunde inte installera yt-dlp.',
    grabberYtdownFallback: 'Öppna YTDown…',
  },
}
