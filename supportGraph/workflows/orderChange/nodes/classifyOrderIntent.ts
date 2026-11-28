import { getModel } from "@/lib/llm";
import {
  GraphNode,
  Command
} from "@langchain/langgraph";
import * as z from "zod";
import { SystemMessage } from "@langchain/core/messages";

import { OrderFlowSchema } from "..";

const orderIntentSchema = z.object({
  orderIntent: z.enum(["cancellation", "shippingDateChange", "itemsChange"])
})

export const classifyOrderIntent: GraphNode<OrderFlowSchema> = async (state) => {

  const llm = getModel("extraction")

  const structuredLlm = llm.withStructuredOutput(orderIntentSchema)

  const classificationPrompt = `Analyze this request and classify it filling the field "intent" of your classification schema.`
  const classification = await structuredLlm.invoke([new SystemMessage(classificationPrompt), ...state.messages])

  // Store classification as a single object in state
  return new Command({
    update: { orderIntent: classification.orderIntent },
    goto: "collectOrderInfo"
  });

}