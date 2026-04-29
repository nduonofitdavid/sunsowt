import type { GradientProp } from "../types/interface";

const BlackGradient = ({dir}: GradientProp) => {
    return <div className={`h-32 absolute bottom-0 w-full bg-gradient-to-${dir} from-black to-transparent from-30% to-70%`}></div>
}

export default BlackGradient;