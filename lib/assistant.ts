export type AssistantTurn = {
  message: string;
  options?: string[];
  booking?: { topic: string; summary: string };
};

type Choice = {
  match: string[];
  message: string;
  options?: string[];
  booking?: { topic: string; summary: string };
};

const tree: Record<string, Choice> = {
  start: {
    match: [],
    message: "What should we look at?",
    options: ["Orders and customers", "A team on a schedule", "A website or an app", "Reporting and paperwork", "Something messier"],
  },
};

const replies: Choice[] = [
  {
    match: ["orders", "customers"],
    message: "A new order can text the customer, reserve the stock, and write the row. Nobody copies it across.",
    options: ["Book a call about this", "Something else"],
    booking: {
      topic: "Orders and customers",
      summary: "Order lands, customer is texted, stock is reserved, the sheet updates.",
    },
  },
  {
    match: ["schedule", "team"],
    message: "A request becomes a confirmed slot, a reminder, and a note in the job file. The group text can retire.",
    options: ["Book a call about this", "Something else"],
    booking: {
      topic: "Scheduling",
      summary: "Requests confirm themselves, with a reminder and a note in the job file.",
    },
  },
  {
    match: ["website", "app"],
    message: "The site or the app is the front door. What matters is that an inquiry lands where the work already starts.",
    options: ["Book a call about this", "Something else"],
    booking: {
      topic: "Website or app",
      summary: "A site or app that files the inquiry where the work starts.",
    },
  },
  {
    match: ["report", "paper"],
    message: "The numbers can collect themselves into one view on Monday. The export ritual does not need a person.",
    options: ["Book a call about this", "Something else"],
    booking: {
      topic: "Reporting",
      summary: "Reports collect themselves into one Monday view.",
    },
  },
  {
    match: ["mess"],
    message: "Tell us the step a person still does by hand. That step is usually the whole project.",
    options: ["Book a call", "Start over"],
    booking: {
      topic: "A messy handoff",
      summary: "There is a step a person still does by hand.",
    },
  },
  {
    match: ["book"],
    message: "Leave a time that works. Josh reads these.",
    booking: { topic: "A call", summary: "Visitor asked to book a call." },
  },
  {
    match: ["else", "start over", "something else"],
    message: "What should we look at?",
    options: ["Orders and customers", "A team on a schedule", "A website or an app", "Reporting and paperwork", "Something messier"],
  },
];

export function scriptedReply(choice: string): AssistantTurn {
  const text = choice.trim().toLowerCase();
  if (!text || text === "start") {
    return { message: tree.start.message, options: tree.start.options };
  }
  const found = replies.find((reply) => reply.match.some((needle) => text.includes(needle)));
  if (!found) {
    return {
      message: "Say a little more about the step that eats the hour. Or start from the list.",
      options: tree.start.options,
    };
  }
  return { message: found.message, options: found.options, booking: found.booking };
}

export async function assistantReply(choice: string, history: { role: string; content: string }[]): Promise<AssistantTurn> {
  if (process.env.AIM_ASSISTANT_PROVIDER === "openai" && process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          temperature: 0.4,
          messages: [
            {
              role: "system",
              content:
                "You are Aim, a calm studio guide for Aim Automation Inc. They build custom software, apps, websites, and business automations. Never invent client names. Do not mention a town or street address. Keep replies under 60 words. Offer at most 3 short next choices, and when the visitor is ready, tell them they can book a call. Return JSON {\"message\": string, \"options\": string[] }.",
            },
            ...history.slice(-8).map((item) => ({ role: item.role, content: item.content })),
            { role: "user", content: choice },
          ],
          response_format: { type: "json_object" },
        }),
      });
      if (response.ok) {
        const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
        const parsed = JSON.parse(body.choices?.[0]?.message?.content || "{}") as { message?: string; options?: string[] };
        if (parsed.message) {
          const booking = /book/i.test(choice)
            ? { topic: "A call", summary: history.map((item) => item.content).join(" ").slice(0, 400) }
            : undefined;
          return { message: parsed.message, options: parsed.options?.slice(0, 4), booking };
        }
      }
    } catch {
      // Fall through to the scripted guide.
    }
  }
  return scriptedReply(choice);
}
