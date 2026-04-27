import { generalContext } from "../contexts/general.context";
import { useContext } from "react";

const useGeneral = () => {
    const context = useContext(generalContext);
    if (!context) {
        throw new Error('GeneralContext not used within provider');
    }
    return context;
}

export default useGeneral;