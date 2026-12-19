export type CharacterId = 'scout' | 'medic' | 'assault'

export type SkillId = 'drone' | 'dart' | 'heal' | 'stim' | 'blink' | 'stealth'

export type CharacterDef = {
  id: CharacterId
  accent: string
  skillE: SkillId
  skillF: SkillId
}

export const CHARACTER_LIST: CharacterDef[] = [
  { id: 'scout', accent: '#38bdf8', skillE: 'drone', skillF: 'dart' },
  { id: 'medic', accent: '#34d399', skillE: 'heal', skillF: 'stim' },
  { id: 'assault', accent: '#fb923c', skillE: 'blink', skillF: 'stealth' },
]

export function getCharacter(id: CharacterId) {
  return CHARACTER_LIST.find((item) => item.id === id) ?? CHARACTER_LIST[0]
}

export const DRONE_MS = 15_000
export const DRONE_CD_MS = 20_000
export const DART_CD_MS = 30_000
export const DART_DAMAGE = 300
export const DART_RANGE = 90
export const HEAL_CD_MS = 50_000
export const STIM_CD_MS = 50_000
export const STIM_MS = 8_000
export const STIM_MUL = 1.3
export const BLINK_CD_MS = 40_000
export const BLINK_CHARGES = 3
export const BLINK_DIST = 4.6
export const BLINK_GAP_MS = 350
export const STEALTH_CD_MS = 40_000
export const STEALTH_MS = 5_000
