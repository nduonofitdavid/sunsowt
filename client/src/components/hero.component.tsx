import { assets } from "../assets/assets";

const Hero = () => {
    return (
        <div className="flex justify-center items-center h-[100vh] w-full bg-black bg-cover bg-no-repeat" style={{ backgroundImage: `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url('${assets.heroBgPath}')` }}>
            <img src={assets.sunWhiteLarge} alt="sunsowt-logo" className="" />
        </div>
    )
}

export default Hero;

