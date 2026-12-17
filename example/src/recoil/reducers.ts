import { useAtoms } from './useAtoms'

export const useReducer = () => {
    const { setAtomOpacity } = useAtoms()

    const updateOpacity = (val: number) => setAtomOpacity(val)

    return { updateOpacity }
}
