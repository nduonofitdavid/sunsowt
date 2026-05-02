import type { dirF } from "../types/interface";


const BlackGradient = ({dir}: dirF) => {
    return <div className={`h-32 absolute bottom-0 w-full bg-gradient-to-${dir} from-black from-50% to-transparent`}></div>
}

export default BlackGradient;