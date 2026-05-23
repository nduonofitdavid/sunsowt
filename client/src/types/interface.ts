export interface GeneralContext {
    isMenuOpen: boolean
    setIsMenuOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export interface Children {
    children: React.ReactNode
}

export interface EventCardPayload {
    id: string
    imagePath: string
    title: string
    description: string
    location: string
    date: string
    endDate: string
    prices: TicketPrices
}

export type ticketType = "regular" | "vip" | "backstage" | "vvip" | "backstageMTG";

export interface TicketPrices {
  "regular": number
  "vip": number
  "backstage": number
  "vvip": number
  "backstageMTG": number
}

export interface ticketPayload {
    event_id: string
    firstname: string
    lastname: string
    email: string
    count: number
    type: ticketType
}

export type PositiveInteger = number & { __brand: "PositiveInteger" };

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

export interface orangeMessageBar {
    question: string
    path: string
    btnMessage: string
}

export interface PartnershipCard {
    id: number
    type: string
    title: string
    description: string
    featurelist: string[]
}

export interface PartnershipCardProps {
    partnership: PartnershipCard
}