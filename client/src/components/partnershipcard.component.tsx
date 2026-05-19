import { ChevronRight } from "lucide-react";
import type { PartnershipCardProps } from "../types/interface";

const PartnershipCardComponent = ({ partnership }: PartnershipCardProps) => {
    return <div className={`z-60 border ${partnership.id === 1 ? "border-primary" : "border-gray-text"} rounded rounded-lg  md:m-0 py-5 xl:py-15 h-[350px] xl:h-[433px] w-[300px] sm:w-[350px] md:w-[313px] lg:w-[413px] bg-dark-gray space-grotesk px-10 flex flex-col justify-between`}>
        <div className="h-[29px] w-[90px] text-primary bg-primary/30 flex items-center justify-center">
            <p>{partnership.type}</p>
        </div>
        <div>
            <p className="space-grotesk-bold text-base lg:text-lg">{partnership.title}</p>
            <div className="text-sm lg:text-base">
                <p>{partnership.description}</p>
            </div>
            <ul className="list-disc marker:text-primary pl-5 text-sm lg:text-base">
                {partnership.featurelist.map((feature, index) => (
                    <li key={index}>{feature}</li>
                ))}
            </ul>
        </div>
        <a href="/contact-us" className="text-primary"><div className="flex items-center gap-1"><p>enquire</p> <ChevronRight /></div></a>
    </div>
}

export default PartnershipCardComponent;