import { atom } from 'recoil'

export const AtomOpacity = atom<number>({
    key: 'opacity',
    default: 255
})
