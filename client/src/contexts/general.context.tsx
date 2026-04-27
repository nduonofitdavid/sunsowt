import { createContext, useState } from "react";
import type { GeneralContext, Children } from "../types/interface";

export const generalContext = createContext<GeneralContext | null>(null);

export const GeneralContextProvider = ({children}: Children) => {
    const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
    return <generalContext.Provider value={{isMenuOpen, setIsMenuOpen}}>
        {children}
    </generalContext.Provider>
}