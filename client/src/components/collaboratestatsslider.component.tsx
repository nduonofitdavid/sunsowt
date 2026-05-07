import React, { useEffect, useState } from 'react';
import { Splide, SplideSlide } from '@splidejs/react-splide';
import { AutoScroll } from '@splidejs/splide-extension-auto-scroll';
import '@splidejs/react-splide/css';
import { div } from 'motion/react-client';

interface StatCardData {
    id: number;
    type: string;
    title: string;
    finalValue: number;
    valueRange?: string;
    unit: string;
    border: string;
}

interface AnimatedCounterProps {
    finalValue: number;
    duration?: number;
}

// Animated counter component that counts from 0 to final value
const AnimatedCounter = ({ finalValue, duration = 2000 }: AnimatedCounterProps) => {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let startValue = 0;
        const increment = finalValue / (duration / 50);
        const timer = setInterval(() => {
            startValue += increment;
            if (startValue >= finalValue) {
                setCount(Math.floor(finalValue));
                clearInterval(timer);
            } else {
                setCount(Math.floor(startValue));
            }
        }, 50);

        return () => clearInterval(timer);
    }, [finalValue, duration]);

    return (
        <span className='space-grotesk-bold'>
            {count.toLocaleString()}
        </span>
    );
}

interface AudienceStatsCarouselProps {
    data?: StatCardData[];
}

export const AudienceStatsCarousel = ({
    data = [
        {
            id: 1,
            type: "",
            title: 'total audience reached',
            finalValue: 30000,
            unit: '+',
            border: "border-r-2"
        },
        {
            id: 2,
            type: "div",
            title: '',
            finalValue: 0,
            unit: '',
            border: ""
        },
        {
            id: 3,
            type: "",
            title: 'core age range',
            finalValue: 0,
            valueRange: "18-32",
            unit: '',
            border: "border-r-2"
        },
        {
            id: 4,
            type: "div",
            title: '',
            finalValue: 0,
            unit: '',
            border: ""
        },
        {
            id: 5,
            type: "",
            title: 'repeated attendance',
            finalValue: 80,
            unit: '%',
            border: "border-r-2"
        },
        {
            id: 6,
            type: "div",
            title: '',
            finalValue: 0,
            unit: '',
            border: ""
        },
        {
            id: 7,
            type: "",
            title: 'active cities',
            finalValue: 3,
            unit: '',
            border: ""
        },

    ],
}: AudienceStatsCarouselProps) => {
    const [isMobile, setIsMobile] = useState(true);

    useEffect(() => {
        // Check if screen is mobile on mount and on resize
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 720);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Desktop layout - grid display
    if (!isMobile) {
        return (
            <div className="w-full bg-black text-white py-16 lg:py-24">
                <div className="pl-20 mb-8 sm:mb-20">
                    <h2 className="text-xl sm:text-2xl space-grotesk-bold">
                        Our Impact
                    </h2>
                </div>
                <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 lg:px-20">
                    <div className="flex items-center justify-evenly gap-6 lg:gap-8">
                        {data.map((stat) => {
                            if (stat.type === "div") {
                                return (
                                    <div className='h-20 w-1 bg-dark-gray'></div>
                                )
                            }
                            if (stat.valueRange) {

                                const rangeArr = stat.valueRange.split('-');
                                const startRange = rangeArr[0];
                                const endRange = rangeArr[1];

                                return (<div
                                    key={stat.id}
                                    className={`flex flex-col items-center `}
                                >
                                    <p className='text-3xl space-grotesk-bold'>{startRange} <span className='text-primary'>-</span> {endRange}</p>
                                    <p className='text-sm text-gray-text space-grotesk-bold'>{stat.title}</p>
                                </div>)
                            } else {
                                return (
                                    <div
                                        key={stat.id}
                                        className={`flex flex-col items-center `}
                                    >
                                        <p className='text-3xl space-grotesk-bold'><AnimatedCounter finalValue={stat.finalValue} /><span className='text-primary'>{stat.unit}</span></p>
                                        <p className='text-sm text-gray-text space-grotesk-bold'>{stat.title}</p>
                                    </div>
                                )
                            }
                        })}
                    </div>
                </div>
            </div>
        );
    }

    // Mobile layout - carousel with autoplay
    return (
        <div className="w-full bg-black text-white py-12 sm:py-16">
            <div className="px-5 sm:px-8 mb-10 sm:mb-12">
                <h2 className="text-2xl sm:text-3xl font-bold">
                    Our Impact
                </h2>
            </div>

            <Splide
                options={{
                    type: 'loop',
                    perPage: 2,
                    perMove: 2,
                    gap: '1rem',
                    pagination: false,
                    arrows: false,
                    autoScroll: {
                        pauseOnHover: true,
                        pauseOnFocus: true,
                        rewind: true,
                        speed: 1,
                    },
                    breakpoints: {
                        640: {
                            autoScroll: {
                                speed: 1.5,
                            },
                        },
                    },
                }}
                extensions={{ AutoScroll }}
                className="w-full"
            >
                {data.map((stat) => {
                    if (stat.type === "div") {
                        return (
                            ""
                        )
                    }
                    if (stat.valueRange) {

                        const rangeArr = stat.valueRange.split('-');
                        const startRange = rangeArr[0];
                        const endRange = rangeArr[1];

                        return (<SplideSlide
                            key={stat.id}
                            className={`flex flex-col items-center `}
                        >
                            <p className='text-3xl space-grotesk-bold'>{startRange} <span className='text-primary'>-</span> {endRange}</p>
                            <p className='text-sm text-gray-text space-grotesk-bold'>{stat.title}</p>
                        </SplideSlide>)
                    } else {
                        return (
                            <SplideSlide
                                key={stat.id}
                                className={`flex flex-col items-center `}
                            >
                                <p className='text-3xl space-grotesk-bold'>{stat.finalValue.toLocaleString()}<span className='text-primary'>{stat.unit}</span></p>
                                <p className='text-sm text-gray-text space-grotesk-bold'>{stat.title}</p>
                            </SplideSlide>
                        )
                    }
                })}
            </Splide>
        </div>
    );
}


export default AudienceStatsCarousel;