import { ChevronRight } from "lucide-react";

const PartnerWithUs = () => {
    return <div className="flex items-center justify-between bg-black px-7 h-[121px] text-white bg-primary space-grotesk">
        <p className="space-grotesk-bold">Want to be part of what we build?</p>
        <button className="bg-white hover:bg-cream duration-300 text-primary text-xs h-[58px] md:text-sm md:h-[68px] md:w-[328px] flex items-center justify-between px-5">PARTNER WITH US <ChevronRight /></button>
    </div>
}

export default PartnerWithUs;