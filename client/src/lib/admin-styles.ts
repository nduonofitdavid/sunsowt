import { feedbackError, feedbackSuccess, feedbackNeutral, feedbackWarning } from "./ui-styles";

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 font-display text-xs font-semibold leading-normal whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none";

export const adminButton = `${buttonBase} border-transparent bg-primary text-ink hover:bg-[#ff914d]`;
export const adminSecondaryButton = `${buttonBase} border-control-line bg-surface text-foreground hover:bg-surface-muted`;
export const adminDangerButton = `${buttonBase} border-foreground bg-foreground text-canvas hover:opacity-80`;
export const adminIconButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-control-line bg-surface text-subtle transition-colors hover:bg-surface-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none";
export const adminTextLink =
  "inline-flex items-center gap-1.5 rounded-sm bg-transparent p-0 text-left font-display text-xs font-medium text-deep-primary transition-colors hover:underline hover:underline-offset-4 disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none";

export const adminPanel =
  "min-w-0 overflow-hidden rounded-xl border border-line bg-surface";
export const adminInput =
  "min-h-11 w-full min-w-0 rounded-lg border border-control-line bg-field px-3 py-2.5 font-sans text-base leading-relaxed text-foreground placeholder:text-subtle focus:border-deep-primary disabled:opacity-60 md:text-xs";
export const adminField = [
  "flex min-w-0 flex-col gap-2 font-display text-xs text-subtle",
  "[&_:is(input,select,textarea)]:min-h-11 [&_:is(input,select,textarea)]:w-full [&_:is(input,select,textarea)]:min-w-0 [&_:is(input,select,textarea)]:rounded-lg [&_:is(input,select,textarea)]:border [&_:is(input,select,textarea)]:border-control-line [&_:is(input,select,textarea)]:bg-field [&_:is(input,select,textarea)]:px-3 [&_:is(input,select,textarea)]:py-2.5 [&_:is(input,select,textarea)]:font-sans [&_:is(input,select,textarea)]:text-base [&_:is(input,select,textarea)]:leading-relaxed [&_:is(input,select,textarea)]:text-foreground md:[&_:is(input,select,textarea)]:text-xs",
  "[&_textarea]:resize-y [&_small]:font-sans [&_small]:text-[10px] [&_small]:leading-relaxed [&_small]:text-subtle",
  "[&_:is(input,select,textarea):focus]:border-deep-primary",
].join(" ");
export const adminHint = "text-[11px] leading-relaxed text-subtle";
export const adminModalBody = "m-0 min-w-0 border-0 px-5 py-6 sm:px-7";
export const adminModalFooter =
  "flex flex-wrap items-center justify-end gap-2.5 bg-surface-muted px-5 py-5 sm:px-7";
export const adminTableWrap = "min-w-0 overflow-x-auto";
export const adminTable = [
  "block w-full border-collapse text-left text-xs leading-relaxed md:table",
  "[&_thead]:hidden [&_thead]:bg-surface-muted [&_thead]:font-display [&_thead]:text-subtle md:[&_thead]:table-header-group",
  "[&_th]:px-4 [&_th]:py-3 [&_th]:text-[11px] [&_th]:font-normal [&_th]:whitespace-nowrap",
  "[&_tbody]:block md:[&_tbody]:table-row-group [&_tbody_tr]:grid [&_tbody_tr]:grid-cols-2 [&_tbody_tr]:gap-x-4 [&_tbody_tr]:gap-y-3 [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_tbody_tr]:px-4 [&_tbody_tr]:py-4 [&_tbody_tr]:hover:bg-surface-muted md:[&_tbody_tr]:table-row md:[&_tbody_tr]:border-0 md:[&_tbody_tr]:p-0",
  "[&_td]:block [&_td]:min-w-0 [&_td]:align-middle [&_td]:wrap-anywhere md:[&_td]:table-cell md:[&_td]:border-t md:[&_td]:border-line md:[&_td]:px-4 md:[&_td]:py-4",
  "[&_td:first-child]:col-span-full md:[&_td:first-child]:pl-6 md:[&_th:first-child]:pl-6 md:[&_td:last-child]:pr-6 md:[&_th:last-child]:pr-6",
  "max-md:[&_td:not(:first-child)]:before:mb-1 max-md:[&_td:not(:first-child)]:before:block max-md:[&_td:not(:first-child)]:before:font-display max-md:[&_td:not(:first-child)]:before:text-[10px] max-md:[&_td:not(:first-child)]:before:text-subtle max-md:[&_td:not(:first-child)]:before:content-[attr(data-label)]",
  "max-md:[&_td:last-child]:col-start-2 max-md:[&_td:last-child]:flex max-md:[&_td:last-child]:items-center max-md:[&_td:last-child]:justify-end max-md:[&_td:last-child]:before:hidden",
  "[&_td>strong]:block [&_td>strong]:text-xs [&_td>strong]:font-normal [&_td>span:not([data-status-badge])]:mt-1 [&_td>span:not([data-status-badge])]:block [&_td>span:not([data-status-badge])]:text-[11px] [&_td>span:not([data-status-badge])]:text-subtle",
].join(" ");
export const adminDetailList = [
  "m-0 p-0 [&>div]:grid [&>div]:grid-cols-[82px_minmax(0,1fr)] [&>div]:gap-2.5 [&>div]:border-b [&>div]:border-line [&>div]:py-3.5 sm:[&>div]:grid-cols-[100px_minmax(0,1fr)] sm:[&>div]:gap-4",
  "[&_dt]:text-[11px] [&_dt]:text-subtle [&_dd]:m-0 [&_dd]:text-xs [&_dd]:wrap-anywhere [&_small]:mt-1 [&_small]:block [&_small]:text-[11px] [&_small]:text-subtle",
].join(" ");

const feedbackBase =
  "flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-relaxed [&>svg]:mt-0.5 [&>svg]:shrink-0";
export const adminFeedbackError = `${feedbackBase} ${feedbackError}`;
export const adminFeedbackSuccess = `${feedbackBase} ${feedbackSuccess}`;
export const adminFeedbackNeutral = `${feedbackBase} ${feedbackNeutral}`;
export const adminFeedbackWarning = `${feedbackBase} ${feedbackWarning}`;
