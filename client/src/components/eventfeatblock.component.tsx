import type { eventFeatBlockPayload } from "../types/interface";

const EventFeatBlock = ({ icon, top, bottom }: eventFeatBlockPayload) => {
  return (
    <div className="w-[231px] h-[74px] bg-deep-gray text-gray-text">
      {icon}
      <div>
        <p>{top}</p>
        <p className="text-white">{bottom}</p>
      </div>
    </div>
  );
};

export default EventFeatBlock;
