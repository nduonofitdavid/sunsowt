import { ChevronRight } from "lucide-react";
import type { orangeMessageBar } from "../types/interface";
import { useNavigate } from "react-router-dom";

const PartnerWithUs = ({question, path, btnMessage}: orangeMessageBar) => {
    const navigate = useNavigate();

    return <div className="flex items-center justify-between bg-black px-7 h-[121px] text-white bg-primary space-grotesk">
        <p className="space-grotesk-bold">{question}</p>
        <button onClick={() => navigate(path)} className="bg-white hover:bg-black hover:text-white ease-in duration-300 text-primary text-xs h-[58px] md:text-sm md:h-[68px] flex items-center justify-between px-5">{btnMessage} <ChevronRight /></button>
    </div>
}

export default PartnerWithUs;