import { useEffect, useState } from "react";
import BlackGradient from "./blackgradient.component";
import type { filter } from "../types/interface";
import { Search } from "lucide-react";

const EventsIntro = () => {
  const [filter, setFilter] = useState<filter>("all");
  const filterNames: filter[] = [
    "all",
    "dj nights",
    "rooftop",
    "activations",
    "private",
  ];

  const [searchInput, setSearchInput] = useState<string>("");

  useEffect(() => {
    setFilter("all");
  }, []);

  return (
    <>
      <div className="relative bg-deep-gray text-white pt-[120px]">
        <div className="px-10 md:px-20 h-[644px] space-grotesk flex flex-col lg:flex-row items-center sm:items-start lg:items-center justify-between">
          <div className="">
            <p className="text-primary text-sm md:text-md lg:text-lg">Upcoming</p>
            <p className="space-grotesk-bold text-3xl lg:text-6xl mt-2">
              The lineup.
            </p>
            <p className="space-grotesk-bold text-[16px] lg:text-[30px] text-primary">
              Be in the room.
            </p>
            <div className="text-gray-text mt-5 text-sm md:text-md w-[90%] xl:w-[50%] ">
              <p>
                Every event is limited. Every edition is different. Don't scroll
                past something you'll regret missing.
              </p>
            </div>
          </div>
          <div className="text-gray-text space-grotesk-bold pb-40 sm:pl-50 md:pl-80 sm:pt-10">
            <p className="text-sm lg:text-md 2xl:text-xl text-right">Filter by type</p>
            <div className="mt-5 grid grid-cols-3 gap-2 justify-end">
              {filterNames.map((category, index) => (
                <button
                  className={`2xl:w-[155px] h-[47px] text-sm lg:text-md 2xl:text-lg border-2 ${filter === category ? "border-primary bg-black text-white" : "border-gray-relaxed bg-transparent text-gray-text"}`}
                  key={index}
                  onClick={() => setFilter(category)}
                >
                  {category}
                </button>
              ))}
            </div>
            <div className="flex items-center mt-10 lg:mt-15 xl:mt-20">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="outline-none md:w-[304px] h-[41px] md:h-[61px] bg-white border-primary border-2 text-right text-black px-2"
                placeholder="search for an event..."
              />
              <button className="text-white flex items-center justify-center w-[52px] md:w-[73px] h-[41px] md:h-[61px] bg-black border-primary border 2">
                <Search />
              </button>
            </div>
          </div>
        </div>
        <BlackGradient dir="t" />
      </div>
    </>
  );
};
export default EventsIntro;
