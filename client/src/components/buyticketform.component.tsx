import { useEffect, useState } from "react";
import { assets } from "../assets/assets";
import type { EventCardPropsV, PositiveInteger } from "../types/interface";
import { minVal } from "../lib/utils";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { ticketType } from "../types/interface";
import toast from "react-hot-toast";
import BuyTicketEventInfo from "./buyticketeventinfo.component";

const BuyTicketForm = ({ event }: EventCardPropsV) => {
  const [ticketCount, setTicketCount] = useState<number>(1);
  const [firstname, setFirstName] = useState<string>("");
  const [lastname, setLastName] = useState<string>("");
  const [email, setEmail] = useState<string>("");

  const buttonTitles_ = {
    regular: "A regular ticket for a concert",
    vip: "A ticket with elevated privileges",
    backstage: "A ticket that grants access to backstage",
    vvip: "A ticket that grants access to backstage plus elevated priviledges",
    backstageMTG:
      "A ticket that grants access to backstage where you can meet crew",
  };

  const [buttonTitles, _setButtonTitles] = useState(buttonTitles_);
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

  const isPositiveInteger = (val: number): val is PositiveInteger => {
    return Number.isInteger(val) && val > 0;
  };

  const setBookingTotal = () => {
    const pricePerTicket = event.prices[ticketType];
    setTotal(pricePerTicket * ticketCount);
  };

  const handleSetTicketCount = (value: number) => {
    if (isPositiveInteger(value)) {
      setTicketCount(value);
    } else {
      return toast.error("The number of tickets you entered is invalid", {
        className: "text-sm",
        style: {
          backgroundColor: "rgba(255, 255, 255, 0.1)", // Semi-transparent white
          backdropFilter: "blur(12px)", // The glass blur effect
          WebkitBackdropFilter: "blur(12px)", // Safari support
          border: "1px solid rgba(255, 255, 255, 0.2)", // Subtle glass edge
          boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.37)", // Depth shadow
          color: "white",
          borderRadius: "12px", // Smooth corners for the glass look
        },
      });
    }
  };

  const incrementTicketCount = () => {
    const newCount = ticketCount + 1;
    handleSetTicketCount(newCount);
  };

  const decrementTicketCount = () => {
    const newCount = ticketCount - 1;
    if (newCount <= 1) {
      handleSetTicketCount(newCount);
      return;
    }
    handleSetTicketCount(newCount);
  };

  const handleSubmit = () => {
    // const payloadType: ticketPayload = {
    //   event_id: event.id,
    //   firstname: firstname,
    //   lastname: lastname,
    //   email: email,
    //   count: ticketCount,
    //   type: ticketType,
    // };



    toast.loading("initiating payment");
  };

  useEffect(() => {
    setBookingTotal();
  }, [ticketCount, ticketType]);

  return (
    <div
      id="buy-ticket-form"
      className="bg-gray-relaxed text-white space-grotesk lg:w-[570px] p-5 rounded rounded-md mx-6"
    >
      <div className="w-full flex justify-center">
        <img
          src={assets.sunWhiteScale}
          alt="sunsowt logo"
          className="h-[20px]"
        />
      </div>
      <BuyTicketEventInfo event={event} />
      <div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 ">
          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="text-sm space-grotesk-bold">
              firstname
            </label>
            <input
              type="text"
              maxLength={256}
              required
              id="name"
              value={firstname}
              className="w-[70%] lg:w-[300px] h-[49px] outline-none text-sm border-1 p-3 border-primary rounded bg-white outline-none border-primary border-2px text-black"
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="enter your name..."
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="text-sm space-grotesk-bold">
              lastname
            </label>
            <input
              type="text"
              maxLength={256}
              required
              id="name"
              value={lastname}
              className="w-[70%] lg:w-[300px] h-[49px] outline-none text-sm border-1 p-3 border-primary rounded bg-white outline-none border-primary border-2px text-black"
              onChange={(e) => setLastName(e.target.value)}
              placeholder="enter your name..."
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm space-grotesk-bold">
              email
            </label>

            <input
              type="email"
              maxLength={256}
              required
              id="email"
              value={email}
              className="w-[70%] lg:w-[300px] h-[49px] outline-none text-sm border-1 p-3 border-primary rounded bg-white outline-none border-primary border-2px text-black"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="enter your email"
            />
          </div>

          <div>
            <label
              htmlFor="ticket-count"
              className="text-sm space-grotesk-bold"
            >
              number of ticket
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                id="ticket-count"
                required
                value={ticketCount}
                onChange={(e) => handleSetTicketCount(Number(e.target.value))}
                className="bg-white border-2 border-primary rounded [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none outline-none text-black border-primary text-center space-grotesk-bold border-2px text-black w-[56px] h-[49px]"
              />
              <div className="flex flex-col gap-2">
                <button
                  className="text-primary bg-transparent border-none"
                  onClick={incrementTicketCount}
                  type="button"
                >
                  <ChevronUp className="" />
                </button>
                <button
                  className="text-primary bg-transparent border-none"
                  onClick={decrementTicketCount}
                  type="button"
                >
                  <ChevronDown className="" />
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <label
              htmlFor="ticket-class"
              className="text-sm space-grotesk-bold"
            >
              ticket class
            </label>
            <div className="grid grid-cols-2  lg:grid-cols-3 lg:w-[450px] gap-2">
              {ticketTypes.map((ticket, index) => {
                let ticketName = ticket.toString();
                if (ticket == "backstageMTG") {
                  ticketName = "backstage M & G";
                }
                return (
                  <button
                    className={`w-[130px] sm:w-auto h-[47px] text-sm ${ticketType === ticket ? "border-2 border-primary bg-black text-white" : "border border-gray-text bg-transparent text-gray-text"}`}
                    type="button"
                    title={`${buttonTitles[ticket]}`}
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
            <p className="text-lg space-grotesk-bold">
              Total: ₦{total.toLocaleString("en-GB")}
            </p>
            <button
              type="submit"
              className="text-sm w-[250px] md:w-[280px] h-[67px] bg-primary hover:bg-deep-primary duration-300 transition-colors text-white font-bold mt-5 sm:py-2.5 md:py-3 text-left pl-10 tracking-wide"
            >
              buy ticket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BuyTicketForm;
