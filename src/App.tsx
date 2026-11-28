import { useCallback, useEffect, useState } from 'react'
import { AmbiencePanel } from './components/AmbiencePanel'
import { ImportClipDialog } from './components/ImportClipDialog'
import { MediaLibraryPane } from './components/MediaLibraryPane'
import { DiscordPanel } from './components/DiscordPanel'
import { OptionsPanel } from './components/OptionsPanel'
import { PadGrid } from './components/PadGrid'
import { ProfileNameDialog } from './components/ProfileNameDialog'
import { SceneTabs } from './components/SceneTabs'
import { SceneWidget } from './components/SceneWidget'
import { SoundGrabber } from './components/SoundGrabber'
import { Toolbar } from './components/Toolbar'
import { useDiscord } from './hooks/useDiscord'
import { useComboCapture, useGlobalHotkeyBridge, usePadHotkeys } from './hooks/usePadHotkeys'
import { useSoundboard } from './hooks/useSoundboard'
import { I18nProvider, useI18n } from './i18n/I18nContext'
import type { MessageKey } from './i18n/locales'

function isWidgetRoute(): boolean {
  return window.location.hash.replace(/^#/, '') === 'widget'
}

function AppContent({ sb }: { sb: ReturnType<typeof useSoundboard> }) {
  const { t } = useI18n()
  const discord = useDiscord()
  const [grabberOpen, setGrabberOpen] = useState(false)
  const [discordOpen, setDiscordOpen] = useState(false)

  const hotkeysEnabled =
    sb.ready &&
    !sb.optionsOpen &&
    !discordOpen &&
    !grabberOpen &&
    !sb.bindingPadId &&
    !sb.bindingSceneCycle &&
    !sb.importPrompt &&
    !sb.profileNamePrompt

  usePadHotkeys(sb.triggerByHotkey, sb.handleSceneCombo, hotkeysEnabled)
  useGlobalHotkeyBridge(sb.triggerByHotkey, sb.handleSceneCombo, hotkeysEnabled)

  useEffect(() => {
    if (!window.ezApi?.syncGlobalHotkeys || !sb.ready) return
    const padCombos = [
      ...new Set(
        sb.board.scenes.flatMap((scene) =>
          scene.pads.map((pad) => pad.hotkey).filter((key): key is string => Boolean(key)),
        ),
      ),
    ]
    void window.ezApi.syncGlobalHotkeys({
      padCombos,
      sceneCycleCombo: sb.board.sceneCycleCombo,
    })
  }, [sb.board, sb.ready])

  const { bindingPadId, bindingSceneCycle, setPadHotkey, setSceneCycleCombo, cancelBind } = sb

  const onPadBind = useCallback(
    (combo: string) => {
      if (bindingPadId) setPadHotkey(bindingPadId, combo)
    },
    [bindingPadId, setPadHotkey],
  )

  const onSceneCycleBind = useCallback(
    (combo: string) => {
      if (bindingSceneCycle) setSceneCycleCombo(combo)
    },
    [bindingSceneCycle, setSceneCycleCombo],
  )

  useComboCapture(Boolean(bindingPadId), onPadBind, cancelBind)
  useComboCapture(bindingSceneCycle, onSceneCycleBind, cancelBind)

  useEffect(() => {
    if (!window.ezApi?.onWidgetPad) return
    return window.ezApi.onWidgetPad((padId) => sb.triggerPad(padId))
  }, [sb.triggerPad])

  if (!sb.ready) {
    return (
      <div className="boot">
        <p>{t('loading')}</p>
      </div>
    )
  }

  const errorText =
    sb.error &&
    (['needsDesktop', 'playbackFailed'] as MessageKey[]).includes(sb.error as MessageKey)
      ? t(sb.error as MessageKey)
      : sb.error

  const scene = sb.activeScene

  return (
    <div className="app">
      <Toolbar
        masterVolume={sb.board.masterVolume}
        meterLevel={sb.meterLevel}
        appVersion={sb.appVersion}
        profiles={sb.profiles}
        activeProfileId={sb.board.activeProfileId}
        activeProfileName={sb.board.activeProfileName}
        onMasterVolume={sb.setMasterVolume}
        onStopAll={sb.stopAllSfx}
        onOpenOptions={() => sb.setOptionsOpen(true)}
        onOpenDiscord={() => setDiscordOpen(true)}
        onOpenGrabber={() => setGrabberOpen(true)}
        onSaveProfile={(name) => void sb.saveProfile(name, false)}
        onNewProfile={(name) => void sb.saveProfile(name, true)}
        onLoadProfile={(id) => void sb.loadProfile(id)}
      />

      {errorText ? (
        <div className="banner banner--error" role="alert">
          <span>{errorText}</span>
          <button type="button" onClick={() => sb.setError(null)}>
            {t('errorDismiss')}
          </button>
        </div>
      ) : null}

      <aside className="app__sidebar">
        <SceneTabs
          scenes={sb.board.scenes}
          activeSceneId={sb.board.activeSceneId}
          sceneCycleCombo={sb.board.sceneCycleCombo}
          bindingSceneCycle={sb.bindingSceneCycle}
          editMode={sb.editMode}
          onSelect={sb.setActiveScene}
          onAdd={sb.addScene}
          onRename={sb.renameScene}
          onRemove={sb.removeScene}
          onColor={sb.setSceneColor}
          onStartCycleBind={sb.startSceneCycleBind}
          onClearCycleBind={() => sb.setSceneCycleCombo(null)}
        />

        <MediaLibraryPane
          tree={sb.mediaTree}
          loading={sb.mediaFilesLoading}
          onRefresh={() => void sb.refreshMediaFiles()}
          onOpenFolder={() => void sb.openMediaFolder()}
          onCreateFolder={(parent, name) => void sb.createMediaFolder(parent, name)}
          onDeleteEntry={(path) => void sb.deleteMediaEntry(path)}
          onMoveEntry={(from, to) => void sb.moveMediaEntry(from, to)}
        />
      </aside>

      <PadGrid
        pads={scene.pads}
        rows={scene.rows}
        cols={scene.cols}
        flashId={sb.flashId}
        editMode={sb.editMode}
        bindingPadId={sb.bindingPadId}
        onPlay={sb.triggerPad}
        onAssign={sb.assignToPad}
        onAssignMedia={sb.assignMediaToPad}
        onClear={sb.clearPad}
        onVolume={sb.setPadVolume}
        onRename={sb.renamePad}
        onStartBind={sb.startBind}
        onClearBind={(id) => sb.setPadHotkey(id, null)}
        onColor={sb.setPadColor}
        onRandomizeColors={sb.randomizeActiveScenePadColors}
        onToggleEdit={() => {
          sb.cancelBind()
          sb.setEditMode((v) => !v)
        }}
        onAddRow={sb.addGridRow}
        onAddCol={sb.addGridCol}
        onRemoveRow={sb.removeGridRow}
        onRemoveCol={sb.removeGridCol}
      />

      <AmbiencePanel
        tracks={sb.board.ambience}
        ambienceVolume={sb.board.ambienceVolume}
        playing={sb.playingAmbience}
        onAdd={() => void sb.addAmbience()}
        onRemove={(id) => void sb.removeAmbience(id)}
        onPlay={(id) => void sb.playAmbience(id)}
        onPause={sb.pauseAmbience}
        onStop={(id) => void sb.stopAmbienceTrack(id)}
        onTrackVolume={sb.setAmbienceTrackVolume}
        onMasterVolume={sb.setAmbienceVolume}
        onStopAll={sb.stopAmbience}
      />

      <OptionsPanel
        open={sb.optionsOpen}
        locale={sb.board.locale}
        appVersion={sb.appVersion}
        rows={scene.rows}
        cols={scene.cols}
        sceneWidgetVisible={sb.board.sceneWidgetVisible}
        outputDeviceId={sb.board.outputDeviceId}
        mediaInfo={sb.mediaInfo}
        profiles={sb.profiles}
        activeProfileId={sb.board.activeProfileId}
        onLocale={sb.setLocale}
        onSceneWidgetVisible={sb.setSceneWidgetVisible}
        onOutputDevice={sb.setOutputDeviceId}
        onOpenMediaFolder={() => void sb.openMediaFolder()}
        onPickMediaFolder={() => void sb.pickMediaFolder()}
        onResetMediaFolder={() => void sb.resetMediaFolder()}
        onRenameProfile={(id, name) => void sb.renameProfile(id, name)}
        onDeleteProfile={(id) => void sb.deleteProfile(id)}
        onClose={() => sb.setOptionsOpen(false)}
      />

      <DiscordPanel
        open={discordOpen}
        discordFunnelEnabled={sb.board.discordFunnelEnabled}
        discordFunnelDeviceId={sb.board.discordFunnelDeviceId}
        discordFunnelVolume={sb.board.discordFunnelVolume}
        onDiscordFunnelEnabled={sb.setDiscordFunnelEnabled}
        onDiscordFunnelDevice={sb.setDiscordFunnelDeviceId}
        onDiscordFunnelVolume={sb.setDiscordFunnelVolume}
        discord={discord.status}
        discordBusy={discord.busy}
        onDiscordLogin={() => void discord.login()}
        onDiscordLogout={() => void discord.logout()}
        onDiscordJoin={(force) => void discord.join(force)}
        onDiscordLeave={() => void discord.leave()}
        onDiscordMute={(muted) => void discord.setMuted(muted)}
        discordRelay={discord.relay}
        discordRelayBusy={discord.relayBusy}
        onDiscordRelaySaveAndStart={(creds) => void discord.saveRelayAndStart(creds)}
        onDiscordRelayStart={() => void discord.startRelay()}
        onDiscordRelayStop={() => void discord.stopRelay()}
        onDiscordRelayClear={() => void discord.clearRelay()}
        onClose={() => setDiscordOpen(false)}
      />

      <SoundGrabber
        open={grabberOpen}
        onClose={() => setGrabberOpen(false)}
        onDownloaded={() => void sb.refreshMediaFiles()}
      />

      <ImportClipDialog
        open={Boolean(sb.importPrompt)}
        defaultName={sb.importPrompt?.defaultName ?? ''}
        fileLabel={sb.importPrompt?.path ?? ''}
        onConfirm={(result) => sb.resolveImportPrompt(result)}
        onCancel={() => sb.resolveImportPrompt(null)}
      />

      <ProfileNameDialog
        open={Boolean(sb.profileNamePrompt)}
        title={sb.profileNamePrompt?.title ?? t('profileName')}
        defaultName={sb.profileNamePrompt?.defaultName ?? ''}
        onConfirm={(name) => sb.resolveProfileNamePrompt(name)}
        onCancel={() => sb.resolveProfileNamePrompt(null)}
      />
    </div>
  )
}

function MainApp() {
  const sb = useSoundboard()

  return (
    <I18nProvider locale={sb.board.locale}>
      <AppContent sb={sb} />
    </I18nProvider>
  )
}

export default function App() {
  if (isWidgetRoute()) {
    return <SceneWidget />
  }
  return <MainApp />
}
