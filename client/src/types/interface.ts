export interface GeneralContext {
    isMenuOpen: boolean
    setIsMenuOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export interface Children {
    children: React.ReactNode
}