import { createContext, useContext } from 'react'

export type ToastUndo = () => void | Promise<void>

/** Show a short message; pass `undo` to add a big Undo button (use this instead of "Are you sure?"). */
export const ToastContext = createContext<(message: string, undo?: ToastUndo) => void>(() => {})
export const useToast = () => useContext(ToastContext)
