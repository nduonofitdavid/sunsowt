export interface GeneralContext {
    isMenuOpen: boolean
    setIsMenuOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export interface Children {
    children: React.ReactNode
}

export interface EventCardPayload {
    id: number
    imagePath: string
    title: string
    description: string
    location: string
    date: string
    endDate: string
    minPrice: number
    maxPrice: number
}

export interface EventCardProps {
    event: EventCardPayload
    index: number
}

export interface EventCardPropsV {
    event: EventCardPayload
}

export interface GradientProp {
    dir: string
}

export type filter = "all" | "dj nights" | "rooftop" | "activations" | "private"

export interface eventFeatBlockPayload {
    icon: string
    top: string
    bottom: string
}


export type dirt = "t" | "b" | "l"

export interface dirF {
    dir: dirt
}