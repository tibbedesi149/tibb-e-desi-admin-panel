// Server actions return errors as values because Next.js hides the message of
// anything thrown on the server in production.
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; unauthorized?: boolean };

/** Browser side: returns the data, or throws. Goes to the login page if the session has ended. */
export function unwrap<T>(result: ActionResult<T>): T {
  if (result.ok) return result.data;
  // A full page load clears customer data still held in memory.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (result.unauthorized) window.location.assign('/login');
  throw new Error(result.error);
}
