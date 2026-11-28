import { getModel } from "@/lib/llm";
import {
  GraphNode,
  Command
} from "@langchain/langgraph";
import * as z from "zod";
import { SystemMessage } from "@langchain/core/messages";

import { ChatSupportSchema, ChatSupportState } from "..";

// What the classifier fills in
const intentSchema = z.object({
  intent: z.enum(["conversation", "order_change"]),
})


export const classifyIntent: GraphNode<ChatSupportSchema> = async (state: ChatSupportState) => {

  const llm = getModel()

  const structuredLlm = llm.withStructuredOutput(intentSchema)

  const classificationPrompt = `Analyze this request and classify it filling the field "intent" of your classification schema.`
  const classification = await structuredLlm.invoke([new SystemMessage(classificationPrompt), ...state.messages])

  let nextNode: string = classification.intent === "order_change" ? "order" : "chatWithUser"

  // Store classification as a single object in state
  return new Command({
    update: { intent: classification.intent },
    goto: nextNode,
  });
}