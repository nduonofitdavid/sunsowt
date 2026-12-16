type EventCardToggleProps = {
  expanded: boolean;
  onClick: () => void;
};

const EventCardToggle = ({expanded, onClick}: EventCardToggleProps) => {

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className="whitespace-nowrap font-mono text-[11px] tracking-[0.16em] transition-opacity duration-300 hover:opacity-60" aria-label={expanded ? "Collapse event details" : "Show event details"}>
        {expanded ? "( - )" : "( VIEW + )"}
      </button>
  );
};

export default EventCardToggle;