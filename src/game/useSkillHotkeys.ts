import { useEffect } from 'react'
import { tryUseSkill } from './skills.ts'

export function useSkillHotkeys() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return
      if (event.code === 'KeyE') tryUseSkill('e')
      if (event.code === 'KeyF') tryUseSkill('f')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
