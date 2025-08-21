import { Inngest } from "inngest";

// Create the Inngest client
export const inngest = new Inngest({
  id: "grok-sdr",
  name: "Grok SDR System",
  retries: 2,
});
