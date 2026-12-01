export const enquiryTypes = {
  ticket: "Events & tickets",
  planning: "Event planning & hosting",
  partnership: "Partnerships & sponsorships",
  press: "Press & media",
  other: "Something else",
} as const;

export type EnquiryType = keyof typeof enquiryTypes;
export interface Enquiry { name: string; email: string; type: EnquiryType; message: string }
export const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim() || "davidnduonofit47@gmail.com";
export const isEnquiryType = (value: string | null): value is EnquiryType => value !== null && Object.hasOwn(enquiryTypes, value);

export function formatEnquiry(enquiry: Enquiry) {
  return [`Enquiry: ${enquiryTypes[enquiry.type]}`, `Name: ${enquiry.name.trim()}`, `Email: ${enquiry.email.trim()}`, "", enquiry.message.trim()].join("\r\n");
}

export function enquiryMailto(enquiry: Enquiry) {
  const recipient = encodeURIComponent(contactEmail).replace("%40", "@");
  const subject = encodeURIComponent(`Sunsowt enquiry: ${enquiryTypes[enquiry.type]}`);
  return `mailto:${recipient}?subject=${subject}&body=${encodeURIComponent(formatEnquiry(enquiry))}`;
}
