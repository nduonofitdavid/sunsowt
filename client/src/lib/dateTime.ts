export const getDate = (dateStr: string): string => {
  const date = new Date(dateStr);

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
};


export const getTime = (dateStr: string): string => {
  const date = new Date(dateStr);
  const timeString = date.toLocaleString("en-US", {
    hour: "numeric",
    hour12: true,
    timeZone: "Africa/Lagos",
  });
  return timeString
};


