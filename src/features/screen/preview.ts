import { createContext, useContext } from 'react'

/** true inde i kontrolpanelets lille preview: ingen lyd, video eller tung animation. */
export const PreviewContext = createContext(false)
export const usePreview = () => useContext(PreviewContext)
