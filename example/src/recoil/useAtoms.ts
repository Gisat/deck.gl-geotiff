import { useRecoilState } from 'recoil'
import { AtomOpacity } from './atoms'
export const useAtoms = () => {
    const [atomOpacity, setAtomOpacity] = useRecoilState(AtomOpacity)
    return { atomOpacity, setAtomOpacity }
}
