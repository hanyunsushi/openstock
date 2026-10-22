import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { alertsEnabled } from "@/lib/market-data";
import { sendWeeklyNewsSummary, sendSignUpEmail, checkStockAlerts } from "@/lib/inngest/functions";

export const { GET, POST, PUT } = serve({
    client: inngest,
    // The alert checker is gated by the configured realtime quote mode.
    functions: [sendSignUpEmail, sendWeeklyNewsSummary, ...(alertsEnabled ? [checkStockAlerts] : [])],
})
