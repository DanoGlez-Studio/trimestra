/** Runs once when the server starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startTelemetry } = await import("@/lib/telemetry/send");
  startTelemetry();
  const { startJobs } = await import("@/lib/jobs/start");
  startJobs();
}
