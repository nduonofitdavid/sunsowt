type EventCardHeadingProps = {
  title: string;
  date: string;
  location: string;
  expanded: boolean;
};

const EventCardHeading = ({title, date, location, expanded}: EventCardHeadingProps) => {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3">
      <h2 className="monserat-heavy text-[23px] leading-none md:text-[30px]">
        {title}
      </h2>

      {!expanded && (
        <div className="flex flex-wrap items-center gap-2">
          {[date, location].map((item, index) => (
            <span
              key={`${item}-${index}`}
              className="flex h-fit items-center justify-center bg-white px-3 py-1 font-mono text-[11px] uppercase leading-none text-black">
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventCardHeading;
