export const cardSurface =
  "border border-line bg-surface text-foreground shadow-[0_6px_24px_rgba(23,23,19,0.07)]";

export const interactiveCardSurface = `${cardSurface} transition-shadow hover:border-foreground/35 hover:shadow-[0_10px_30px_rgba(23,23,19,0.11)] motion-reduce:transition-none`;

export const feedbackError = "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-black dark:text-red-200";
export const feedbackSuccess = "border-green-200 bg-green-50 text-green-900 dark:border-green-900/60 dark:bg-black dark:text-green-200";
export const feedbackWarning = "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-black dark:text-amber-200";
export const feedbackNeutral = "border-line bg-surface-muted text-subtle dark:bg-black";
