/** Whether `email` is in a comma-separated list such as `ADMIN_EMAILS`. */
export function isListedEmail(email: string, list: string | undefined): boolean {
  const wanted = email.trim().toLowerCase();
  if (!wanted) return false;
  return (list ?? "").split(",").some((entry) => entry.trim().toLowerCase() === wanted);
}
