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
        <div className="px-10 h-[644px] space-grotesk flex flex-col lg:flex-row items-center sm:items-start lg:items-center justify-between px-20">
          <div className="">
            <p className="text-primary">Upcoming</p>
            <p className="timesnr-font-bold text-[38px] lg:text-[64px]">
              The lineup.
            </p>
            <p className="timesnr-font-bold text-[16px] lg:text-[30px] text-primary">
              Be in the room.
            </p>
            <div className="text-gray-text w-[300px] lx:w-[700px]">
              <p>
                Every event is limited. Every edition is different. Don't scroll
                past something you'll regret missing.
              </p>
            </div>
          </div>
          <div className="text-gray-text space-grotesk-bold pb-40 sm:pl-50 sm:pt-10">
            <p className="text-[16px] text-right">Filter by type</p>
            <div className="mt-5 grid grid-cols-3 gap-2 justify-end">
              {filterNames.map((category, index) => (
                <button
                  className={`md:w-[155px] h-[47px] border-2 ${filter === category ? "border-primary bg-black text-white" : "border-gray-relaxed bg-transparent text-gray-text"}`}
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
                className="outline-none md:w-[304px] h-[61px] bg-white border-primary border-2 text-right text-black px-2"
                placeholder="search for an event..."
              />
              <button className="text-white flex items-center justify-center w-[52px] md:w-[73px] h-[61px] bg-black border-primary border 2">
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
