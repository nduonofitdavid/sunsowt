import BlackGradient from "./blackgradient.component";

const CollaborateIntro = () => {
    return (
        <div className="relative bg-dark-gray text-white pt-[200px] pb-40">
            <div className=" pl-7 md:pl-20 bg-dark-gray flex flex-col gap-3">
                <p className="text-primary space-grotesk text-sm lg:text-lg">
                    partnerships
                </p>
                <p className="text-3xl lg:text-5xl mt-2 text-white space-grotesk-bold">
                    Your brand inside<br />
                    <span className="text-primary">the culture.</span>
                </p>
                <div className="w-[80%] md:w-[500px] text-gray-text">
                    <p className="text-justify text-sm md:text-md">
                        Sunsowt places your brand in front of a young, engaged, taste-making audience, not as an ad, but as part of the experience. We work with brands who want to be felt, not just seen.
                    </p>
                </div>
            </div>
            <BlackGradient />
        </div>
    );
}

export default CollaborateIntro;