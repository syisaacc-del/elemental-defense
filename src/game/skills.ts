import {
  BLINK_CD_MS,
  BLINK_CHARGES,
  BLINK_DIST,
  BLINK_GAP_MS,
  DART_CD_MS,
  DART_DAMAGE,
  DART_RANGE,
  DRONE_CD_MS,
  DRONE_MS,
  HEAL_CD_MS,
  STEALTH_CD_MS,
  STEALTH_MS,
  STIM_CD_MS,
  STIM_MS,
  getCharacter,
} from '../data/characters.ts'
import { VERSUS_HP, remotePlayer, remoteRayHit, useVersusStore, versusSendDart, versusSendHit } from './net/peer.ts'
import { playerMotion } from './playerMotion.ts'
import { useGameStore } from '../store/gameStore.ts'
import { useSettingsStore } from '../store/settingsStore.ts'
import { useSkillStore } from '../store/skillStore.ts'

export const pendingSkillFx: { o: [number, number, number]; d: [number, number, number]; color: string }[] = []

export function tickSkills(now = performance.now()) {
  const skills = useSkillStore.getState()
  if (skills.character === 'assault' && skills.blinkCharges < BLINK_CHARGES && now >= skills.eReadyAt && skills.eReadyAt > 0) {
    skills.patch({ blinkCharges: BLINK_CHARGES, eReadyAt: 0 })
  }
}

export function tryUseSkill(slot: 'e' | 'f') {
  const game = useGameStore.getState()
  if (game.mode !== 'versus' || game.phase !== 'playing') return
  if (useSettingsStore.getState().settingsOpen) return
  if (!game.isPointerLocked) return
  if (useVersusStore.getState().phase !== 'playing') return

  const now = performance.now()
  tickSkills(now)
  const skills = useSkillStore.getState()
  const def = getCharacter(skills.character)
  const skill = slot === 'e' ? def.skillE : def.skillF

  if (skill === 'blink') {
    useBlink(now)
    return
  }

  const readyAt = slot === 'e' ? skills.eReadyAt : skills.fReadyAt
  if (now < readyAt) return

  if (skill === 'drone') useDrone(now, slot)
  if (skill === 'dart') useDart(now, slot)
  if (skill === 'heal') useHeal(now, slot)
  if (skill === 'stim') useStim(now, slot)
  if (skill === 'stealth') useStealth(now, slot)
}

function setReady(slot: 'e' | 'f', readyAt: number) {
  useSkillStore.getState().patch(slot === 'e' ? { eReadyAt: readyAt } : { fReadyAt: readyAt })
}

function useDrone(now: number, slot: 'e' | 'f') {
  useSkillStore.getState().patch({ droneUntil: now + DRONE_MS })
  setReady(slot, now + DRONE_CD_MS)
}

function useDart(now: number, slot: 'e' | 'f') {
  setReady(slot, now + DART_CD_MS)
  const origin: [number, number, number] = [playerMotion.x, playerMotion.y + 0.55, playerMotion.z]
  const dir: [number, number, number] = [playerMotion.dx, playerMotion.dy, playerMotion.dz]
  pendingSkillFx.push({ o: origin, d: dir, color: '#67e8f9' })
  versusSendDart(origin, dir)

  if (!remotePlayer.active || remotePlayer.invincible) return
  const dist = remoteRayHit(origin[0], origin[1], origin[2], dir[0], dir[1], dir[2], DART_RANGE)
  if (dist !== null) versusSendHit(DART_DAMAGE)
}

function useHeal(now: number, slot: 'e' | 'f') {
  setReady(slot, now + HEAL_CD_MS)
  const v = useVersusStore.getState()
  if (v.phase === 'playing') v.patch({ myHp: VERSUS_HP })
}

function useStim(now: number, slot: 'e' | 'f') {
  setReady(slot, now + STIM_CD_MS)
  useSkillStore.getState().patch({ stimUntil: now + STIM_MS })
}

function useBlink(now: number) {
  const skills = useSkillStore.getState()
  if (skills.blinkCharges <= 0) {
    if (now >= skills.eReadyAt) skills.patch({ blinkCharges: BLINK_CHARGES, eReadyAt: 0 })
    else return
  }
  if (now < skills.blinkGapUntil) return
  const charges = (skills.blinkCharges > 0 ? skills.blinkCharges : BLINK_CHARGES) - 1
  skills.patch({
    blinkCharges: charges,
    blinkGapUntil: now + BLINK_GAP_MS,
    eReadyAt: charges <= 0 ? now + BLINK_CD_MS : 0,
  })
  playerMotion.pendingBlink = BLINK_DIST
}

function useStealth(now: number, slot: 'e' | 'f') {
  setReady(slot, now + STEALTH_CD_MS)
  useSkillStore.getState().patch({ stealthUntil: now + STEALTH_MS })
}
