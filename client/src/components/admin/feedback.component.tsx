import { adminFeedbackError, adminFeedbackSuccess, } from "../../lib/admin-styles";

export function Feedback({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  if (error)
    return (
      <p role="alert" className={adminFeedbackError}>
        {error}
      </p>
    );
  if (success)
    return (
      <p role="status" className={adminFeedbackSuccess}>
        {success}
      </p>
    );
  return null;
}
