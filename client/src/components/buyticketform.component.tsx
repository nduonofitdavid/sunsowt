import { useEffect, useState } from "react";
import { assets } from "../assets/assets";
import type { EventCardPropsV, ticketPayload } from "../types/interface";
import { minVal } from "../lib/utils";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { ticketType } from "../types/interface";
import toast from "react-hot-toast";

const BuyTicketForm = ({ event }: EventCardPropsV) => {
  const [ticketCount, setTicketCount] = useState<number>(1);
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [total, setTotal] = useState<number>(
    minVal(Object.values(event.prices)),
  );
  const [ticketType, setTicketType] = useState<ticketType>("regular");
  const ticketTypes: ticketType[] = [
    "regular",
    "vip",
    "backstage",
    "vvip",
    "backstageMTG",
  ];

  const incrementTicketCount = () => {
    const newCount = ticketCount + 1;
    setTicketCount(newCount);
  };

  const decrementTicketCount = () => {
    const newCount = ticketCount - 1;
    setTicketCount(newCount);
  };

  const setBookingTotal = () => {
    const pricePerTicket = event.prices[ticketType];
    setTotal(pricePerTicket * ticketCount);
  };

  const handleSubmit = () => {
    const payloadType: ticketPayload = {
        name: name,
        email: email,
        count: ticketCount,
        type: ticketType,
        price: total
    }
    toast.loading("initiating payment");
  }

  useEffect(() => {}, []);

  return (
    <div className="bg-black text-white space-grotesk">
      <div>
        <img src={assets.sunWhiteScale} alt="sunsowt logo" />
      </div>
      <div>
        <form onSubmit={handleSubmit}>
          <label htmlFor="name" className="text-sm space-grotesk-bold">
            name
          </label>
          <input
            type="text"
            maxLength={256}
            required
            id="name"
            value={name}
            className="outline-none border-primary border-2px text-black"
            onChange={(e) => setName(e.target.value)}
          />
          <label htmlFor="email" className="text-sm space-grotesk-bold">
            email
          </label>
          <input
            type="email"
            maxLength={256}
            required
            id="email"
            value={email}
            className="outline-none border-primary border-2px text-black"
            onChange={(e) => setEmail(e.target.value)}
          />
          <div>
            <div>
              <label
                htmlFor="ticket-count"
                className="text-sm space-grotesk-bold"
              >
                number of ticket
              </label>
              <input
                type="number"
                id="ticket-count"
                required
                value={ticketCount}
                onChange={(e) => setTicketCount(Number(e.target.value))}
                className="outline-none text-black border-primary border-2px text-black w-[76px] h-[63px]"
              />
            </div>
            <div className="flex flex-col gap-2">
              <button
                className="text-primary bg-transparent border-none"
                onClick={() => {
                  incrementTicketCount();
                  setBookingTotal();
                }}
              >
                <ChevronUp className="" />
              </button>
              <button
                className="text-primary bg-transparent border-none"
                onClick={() => {
                  decrementTicketCount();
                  setBookingTotal();
                }}
              >
                <ChevronDown className="" />
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="ticket-class">ticket class</label>
            <div>
              {ticketTypes.map((ticket, index) => {
                let ticketName = ticket.toString();
                if (ticket == "backstageMTG") {
                  ticketName = "backstage meet & greet";
                }
                return (
                  <button
                    className={`2xl:w-[155px] h-[47px] text-sm lg:text-md 2xl:text-lg border-2 ${ticketType === ticket ? "border-primary bg-black text-white" : "border-gray-relaxed bg-transparent text-gray-text"}`}
                    type="button"
                    key={index}
                    onClick={() => setTicketType(ticket)}
                  >
                    {ticketName}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p>Total: ₦{total}</p>
            <button type="submit" className="md:w-[280px] h-[67px] bg-primary hover:bg-deep-primary duration-300 transition-colors text-white font-bold mt-10 lg:mt-0 sm:py-2.5 md:py-3 text-sm sm:text-base text-left pl-10 tracking-wide">
              buy ticket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BuyTicketForm;
