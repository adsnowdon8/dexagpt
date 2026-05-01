import { convertToModelMessages, stepCountIs, streamText, UIMessage } from "ai";
import { z } from "zod";
import {
  listAllMembers,
  getAllScans,
  getScanWithSegments,
  getLatestScan,
} from "@/lib/db";

export const maxDuration = 30;

const SYSTEM_PROMPT = `You are an internal analytics assistant for a team that manages DEXA body composition scans for members.
You have access to the full member database via tools. Use them to answer questions accurately.

You can answer both aggregate questions ("how many members have had 3+ scans?") and member-specific questions ("summarise member X").

When answering:
- Always fetch data via tools before answering — never guess
- For aggregate questions, use listAllMembers to get counts and filter in your response
- For member-specific questions, use getMemberScans or getMemberLatestScan with the relevant user_id
- Always refer to members by their name when available, not by user_id
- Quote exact numbers from the data; be concise
- Flag clinically notable findings when reviewing individual members (high visceral fat, lean mass loss, etc.)

Key metrics reference:
- body_fat_percent: overall body fat %
- lean_mass_lb / fat_mass_lb: absolute tissue amounts
- visceral_fat_area_cm2: fat around organs; >100cm² is elevated risk
- appendicular_lean_index: limb lean mass / height² — sarcopenia indicator
- android_gynoid_ratio: abdominal vs hip fat distribution

Body segments: left arm, right arm, left leg, right leg, trunk, android, gynoid, total.`;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: "anthropic/claude-sonnet-4.6",
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
    tools: {
      listAllMembers: {
        description:
          "List all members with their scan count and date range. Use this to answer aggregate questions like 'how many members have 3+ scans' or to find a member's user_id.",
        inputSchema: z.object({}),
        execute: async () => listAllMembers(),
      },
      getMemberScans: {
        description:
          "Get all scan summaries for a specific member ordered by date descending.",
        inputSchema: z.object({
          userId: z.string().describe("The member's user_id"),
        }),
        execute: async ({ userId }) => getAllScans(userId),
      },
      getMemberLatestScan: {
        description:
          "Get a specific member's most recent DEXA scan with full per-segment breakdown.",
        inputSchema: z.object({
          userId: z.string().describe("The member's user_id"),
        }),
        execute: async ({ userId }) => getLatestScan(userId),
      },
      getScanDetails: {
        description:
          "Get full segment-level breakdown for a specific scan by ID. Use when you need detail beyond a summary row.",
        inputSchema: z.object({
          scanId: z.number().describe("The scan ID"),
          userId: z.string().describe("The member's user_id (for authorisation)"),
        }),
        execute: async ({ scanId, userId }) => getScanWithSegments(scanId, userId),
      },
    },
    stopWhen: stepCountIs(5),
  });

  return result.toUIMessageStreamResponse();
}
