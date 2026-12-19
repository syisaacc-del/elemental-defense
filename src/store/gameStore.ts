import { create } from 'zustand'
import { KILL_SCORE, LEAK_SCORE, WEAPON_SWITCH_MS } from '../game/constants.ts'
import {
  MATCH_SECONDS,
  START_BASE_HP,
  START_PLAYER_HP,
  START_SCORE,
  getWeapon,
} from '../data/weapons.ts'
import { STIM_MUL } from '../data/characters.ts'
import { stimActive } from './skillStore.ts'
import type { EndReason, FireResult, GamePhase, LoadoutWeapon, WeaponId } from '../types/game.ts'

type GameStore = {
  phase: GamePhase
  mode: 'solo' | 'versus'
  score: number
  timeLeft: number
  playerHp: number
  baseHp: number
  kills: number
  leaks: number
  endReason: EndReason | null
  selectedWeaponIds: WeaponId[]
  currentSlot: 0 | 1
  loadout: [LoadoutWeapon, LoadoutWeapon] | null
  isPointerLocked: boolean
  isAiming: boolean
  cameraMode: 'fps' | 'tps'
  weaponReadyAt: number
  bounceBomb: boolean
  toggleWeapon: (id: WeaponId) => void
  toggleBounceBomb: () => void
  startGame: () => boolean
  startVersus: (first: WeaponId, second: WeaponId) => void
  switchSlot: (slot: 0 | 1) => void
  cycleWeapon: () => void
  setPointerLocked: (locked: boolean) => void
  setAiming: (aiming: boolean) => void
  toggleCameraMode: () => void
  tryFire: (now: number) => FireResult | null
  beginReload: (now: number) => boolean
  completeReloadIfDue: (now: number) => void
  tick: () => void
  addScore: (amount: number) => void
  recordKill: () => void
  recordLeak: () => void
  resetToLobby: () => void
}

function createLoadoutWeapon(id: WeaponId): LoadoutWeapon {
  const def = getWeapon(id)
  return {
    id,
    ammoInMag: def.magazineSize,
    isReloading: false,
    lastShotAt: 0,
    reloadEndsAt: 0,
    reloadMs: 0,
  }
}

function patchSlot(
  loadout: [LoadoutWeapon, LoadoutWeapon],
  slot: 0 | 1,
  patch: Partial<LoadoutWeapon>,
): [LoadoutWeapon, LoadoutWeapon] {
  const next: [LoadoutWeapon, LoadoutWeapon] = [{ ...loadout[0] }, { ...loadout[1] }]
  next[slot] = { ...next[slot], ...patch }
  return next
}

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'lobby',
  mode: 'solo',
  score: START_SCORE,
  timeLeft: MATCH_SECONDS,
  playerHp: START_PLAYER_HP,
  baseHp: START_BASE_HP,
  kills: 0,
  leaks: 0,
  endReason: null,
  selectedWeaponIds: [],
  currentSlot: 0,
  loadout: null,
  isPointerLocked: false,
  isAiming: false,
  cameraMode: 'fps',
  weaponReadyAt: 0,
  bounceBomb: false,

  toggleBounceBomb: () => {
    const { phase, loadout, currentSlot } = get()
    if (phase !== 'playing' || !loadout) return
    if (loadout[currentSlot].id !== 'fire-sticky') return
    set({ bounceBomb: !get().bounceBomb })
  },

  toggleWeapon: (id) => {
    const { phase, selectedWeaponIds } = get()
    if (phase !== 'lobby') return

    if (selectedWeaponIds.includes(id)) {
      set({ selectedWeaponIds: selectedWeaponIds.filter((item) => item !== id) })
      return
    }

    if (selectedWeaponIds.length >= 2) return
    set({ selectedWeaponIds: [...selectedWeaponIds, id] })
  },

  startGame: () => {
    const { selectedWeaponIds, phase } = get()
    if (phase !== 'lobby' || selectedWeaponIds.length !== 2) return false

    const first = selectedWeaponIds[0]
    const second = selectedWeaponIds[1]
    if (!first || !second) return false

    set({
      phase: 'playing',
      mode: 'solo',
      score: START_SCORE,
      timeLeft: MATCH_SECONDS,
      playerHp: START_PLAYER_HP,
      baseHp: START_BASE_HP,
      currentSlot: 0,
      loadout: [createLoadoutWeapon(first), createLoadoutWeapon(second)],
      isAiming: false,
      cameraMode: 'fps',
      weaponReadyAt: 0,
      bounceBomb: false,
      kills: 0,
      leaks: 0,
      endReason: null,
    })
    return true
  },

  startVersus: (first, second) => {
    if (get().phase !== 'lobby') return
    set({
      phase: 'playing',
      mode: 'versus',
      score: START_SCORE,
      timeLeft: MATCH_SECONDS,
      playerHp: 800,
      baseHp: START_BASE_HP,
      currentSlot: 0,
      loadout: [createLoadoutWeapon(first), createLoadoutWeapon(second)],
      isAiming: false,
      cameraMode: 'fps',
      weaponReadyAt: 0,
      bounceBomb: false,
      kills: 0,
      leaks: 0,
      endReason: null,
    })
  },

  switchSlot: (slot) => {
    const { phase, currentSlot } = get()
    if (phase !== 'playing' || currentSlot === slot) return
    set({
      currentSlot: slot,
      isAiming: false,
      weaponReadyAt: performance.now() + WEAPON_SWITCH_MS,
    })
  },

  cycleWeapon: () => {
    const { currentSlot, switchSlot } = get()
    switchSlot(currentSlot === 0 ? 1 : 0)
  },

  setPointerLocked: (locked) => {
    set({ isPointerLocked: locked, ...(locked ? {} : { isAiming: false }) })
  },

  setAiming: (aiming) => {
    const { phase } = get()
    if (phase !== 'playing') {
      set({ isAiming: false })
      return
    }
    set({ isAiming: aiming })
  },

  toggleCameraMode: () => {
    if (get().phase !== 'playing') return
    set({ cameraMode: get().cameraMode === 'fps' ? 'tps' : 'fps' })
  },

  tryFire: (now) => {
    const { phase, loadout, currentSlot, isPointerLocked, weaponReadyAt, beginReload } = get()
    // 電腦靠 pointer lock；手機版 MobileControls 入局時會 setPointerLocked(true)
    if (phase !== 'playing' || !loadout || !isPointerLocked || now < weaponReadyAt) return null

    const current = loadout[currentSlot]
    if (current.isReloading) return null

    if (current.ammoInMag <= 0) {
      beginReload(now)
      return null
    }

    const def = getWeapon(current.id)
    const ammoInMag = current.ammoInMag - 1
    set({
      loadout: patchSlot(loadout, currentSlot, {
        ammoInMag,
        lastShotAt: now,
      }),
    })

    if (ammoInMag <= 0) beginReload(now)

    return {
      kind: def.kind,
      damage: def.damage,
      aoeRadius: def.aoeRadius,
      accent: def.accent,
      element: def.element,
    }
  },

  beginReload: (now) => {
    const { phase, loadout, currentSlot } = get()
    if (phase !== 'playing' || !loadout) return false

    const current = loadout[currentSlot]
    const def = getWeapon(current.id)
    if (current.isReloading || current.ammoInMag >= def.magazineSize) {
      return false
    }

    const reloadMs = (def.reloadTime * 1000) / (stimActive(now) ? STIM_MUL : 1)
    set({
      loadout: patchSlot(loadout, currentSlot, {
        isReloading: true,
        reloadEndsAt: now + reloadMs,
        reloadMs,
      }),
    })
    return true
  },

  completeReloadIfDue: (now) => {
    const { loadout } = get()
    if (!loadout) return

    let changed = false
    const next: [LoadoutWeapon, LoadoutWeapon] = [{ ...loadout[0] }, { ...loadout[1] }]
    for (const slot of [0, 1] as const) {
      const item = next[slot]
      if (!item.isReloading || now < item.reloadEndsAt) continue
      const def = getWeapon(item.id)
      next[slot] = {
        ...item,
        ammoInMag: def.magazineSize,
        isReloading: false,
        reloadEndsAt: 0,
        reloadMs: 0,
      }
      changed = true
    }
    if (changed) set({ loadout: next })
  },

  tick: () => {
    const { phase, timeLeft } = get()
    if (phase !== 'playing') return
    const next = timeLeft - 1
    if (next <= 0) {
      set({
        timeLeft: 0,
        phase: 'ended',
        endReason: 'time',
        isPointerLocked: false,
        isAiming: false,
      })
      document.exitPointerLock()
      return
    }
    set({ timeLeft: next })
  },

  addScore: (amount) => {
    const next = get().score + amount
    if (next < 0 && get().phase === 'playing') {
      set({
        score: next,
        phase: 'ended',
        endReason: 'score',
        isPointerLocked: false,
        isAiming: false,
      })
      document.exitPointerLock()
      return
    }
    set({ score: next })
  },

  recordKill: () => {
    if (get().phase !== 'playing') return
    set({ kills: get().kills + 1 })
    get().addScore(KILL_SCORE)
  },

  recordLeak: () => {
    if (get().phase !== 'playing') return
    const baseHp = Math.max(0, get().baseHp - 10)
    set({ leaks: get().leaks + 1, baseHp })
    get().addScore(LEAK_SCORE)
  },

  resetToLobby: () => {
    set({
      phase: 'lobby',
      mode: 'solo',
      score: START_SCORE,
      timeLeft: MATCH_SECONDS,
      playerHp: START_PLAYER_HP,
      baseHp: START_BASE_HP,
      selectedWeaponIds: [],
      currentSlot: 0,
      loadout: null,
      isPointerLocked: false,
      isAiming: false,
      cameraMode: 'fps',
      weaponReadyAt: 0,
      bounceBomb: false,
      kills: 0,
      leaks: 0,
      endReason: null,
    })
  },
}))
