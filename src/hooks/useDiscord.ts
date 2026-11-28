import { useCallback, useEffect, useState } from 'react'
import {
  EMPTY_DISCORD_RELAY_STATUS,
  EMPTY_DISCORD_STATUS,
  type DiscordRelayStatus,
  type DiscordStatus,
} from '../lib/discordConfig'
import { setSuppressLocalPlayback } from '../lib/audioEngine'
import { syncFunnelWithDiscord } from '../lib/discordFunnel'
import { setDiscordTapEnabled } from '../lib/discordTap'

export function useDiscord() {
  const [status, setStatus] = useState<DiscordStatus>(EMPTY_DISCORD_STATUS)
  const [relay, setRelay] = useState<DiscordRelayStatus>(EMPTY_DISCORD_RELAY_STATUS)
  const [busy, setBusy] = useState(false)
  const [relayBusy, setRelayBusy] = useState(false)

  useEffect(() => {
    if (!window.ezApi?.discordGetStatus) return
    void window.ezApi.discordGetStatus().then((next) => {
      if (next) setStatus({ ...EMPTY_DISCORD_STATUS, ...next })
    })
    void window.ezApi.discordGetConfig?.().then((cfg) => {
      if (cfg?.inviteUrl) {
        setStatus((prev) => ({ ...prev, inviteUrl: cfg.inviteUrl ?? null }))
      }
    })
    void window.ezApi.discordRelayGetStatus?.().then((next) => {
      if (next) setRelay({ ...EMPTY_DISCORD_RELAY_STATUS, ...next })
    })
    const offStatus = window.ezApi.onDiscordStatus?.((payload) => {
      setStatus((prev) => ({ ...prev, ...payload }))
    })
    const offRelay = window.ezApi.onDiscordRelayStatus?.((payload) => {
      setRelay((prev) => ({ ...prev, ...payload }))
    })
    return () => {
      offStatus?.()
      offRelay?.()
    }
  }, [])

  useEffect(() => {
    const streaming = status.state === 'in_voice' && !status.muted
    setDiscordTapEnabled(streaming)
    setSuppressLocalPlayback(streaming)
    void syncFunnelWithDiscord(streaming)
  }, [status.state, status.muted])

  const login = useCallback(async () => {
    if (!window.ezApi?.discordLogin) return
    setBusy(true)
    try {
      const next = await window.ezApi.discordLogin()
      if (next) setStatus((prev) => ({ ...prev, ...next }))
    } finally {
      setBusy(false)
    }
  }, [])

  const logout = useCallback(async () => {
    if (!window.ezApi?.discordLogout) return
    setBusy(true)
    try {
      const next = await window.ezApi.discordLogout()
      if (next) setStatus({ ...EMPTY_DISCORD_STATUS, ...next, inviteUrl: status.inviteUrl })
    } finally {
      setBusy(false)
    }
  }, [status.inviteUrl])

  const join = useCallback(async (force = false) => {
    if (!window.ezApi?.discordJoin) return null
    setBusy(true)
    try {
      const next = await window.ezApi.discordJoin(force)
      if (next) setStatus((prev) => ({ ...prev, ...next }))
      return next
    } finally {
      setBusy(false)
    }
  }, [])

  const leave = useCallback(async () => {
    if (!window.ezApi?.discordLeave) return
    setBusy(true)
    try {
      const next = await window.ezApi.discordLeave()
      if (next) setStatus((prev) => ({ ...prev, ...next }))
    } finally {
      setBusy(false)
    }
  }, [])

  const setMuted = useCallback(async (muted: boolean) => {
    if (!window.ezApi?.discordSetMuted) return
    const next = await window.ezApi.discordSetMuted(muted)
    if (next) setStatus((prev) => ({ ...prev, ...next }))
  }, [])

  const saveRelayAndStart = useCallback(
    async (creds: { clientId: string; clientSecret: string; botToken: string }) => {
      if (!window.ezApi?.discordRelaySaveAndStart) return null
      setRelayBusy(true)
      try {
        const next = await window.ezApi.discordRelaySaveAndStart(creds)
        if (next) setRelay({ ...EMPTY_DISCORD_RELAY_STATUS, ...next })
        if (next?.state === 'running') {
          const cfg = await window.ezApi.discordGetConfig?.()
          if (cfg?.inviteUrl) {
            setStatus((prev) => ({ ...prev, inviteUrl: cfg.inviteUrl ?? null }))
          }
        }
        return next
      } finally {
        setRelayBusy(false)
      }
    },
    [],
  )

  const startRelay = useCallback(async () => {
    if (!window.ezApi?.discordRelayStart) return null
    setRelayBusy(true)
    try {
      const next = await window.ezApi.discordRelayStart()
      if (next) setRelay({ ...EMPTY_DISCORD_RELAY_STATUS, ...next })
      return next
    } finally {
      setRelayBusy(false)
    }
  }, [])

  const stopRelay = useCallback(async () => {
    if (!window.ezApi?.discordRelayStop) return null
    setRelayBusy(true)
    try {
      const next = await window.ezApi.discordRelayStop()
      if (next) setRelay({ ...EMPTY_DISCORD_RELAY_STATUS, ...next })
      return next
    } finally {
      setRelayBusy(false)
    }
  }, [])

  const clearRelay = useCallback(async () => {
    if (!window.ezApi?.discordRelayClear) return null
    setRelayBusy(true)
    try {
      const next = await window.ezApi.discordRelayClear()
      if (next) setRelay({ ...EMPTY_DISCORD_RELAY_STATUS, ...next })
      setStatus((prev) => ({ ...prev, inviteUrl: null }))
      return next
    } finally {
      setRelayBusy(false)
    }
  }, [])

  return {
    status,
    busy,
    login,
    logout,
    join,
    leave,
    setMuted,
    relay,
    relayBusy,
    saveRelayAndStart,
    startRelay,
    stopRelay,
    clearRelay,
  }
}
