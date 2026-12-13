/**
 * Analytics events. PostHog plugs in here later (app-plan.md §3); until then, events go to the console in dev.
 * Every lesson event carries the lesson's contentVersion, so each result traces to the exact version seen.
 * Never pass names or emails.
 */
type Props = Record<string, string | number | boolean | null>;
type Sink = (event: string, props: Props) => void;

let sink: Sink = (e, p) => {
  if (import.meta.env.DEV) console.debug("[track]", e, p);
};

export const setTrackSink = (s: Sink) => {
  sink = s;
};

export function track(event: string, props: Props = {}) {
  try {
    sink(event, props);
  } catch {
    /* analytics must never break a lesson */
  }
}
