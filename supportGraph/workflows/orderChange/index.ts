import { getModel } from "@/lib/llm";
import {
  StateGraph,
  StateSchema,
  MessagesValue,
  GraphNode,
  START,
  END,
  Command,
  MemorySaver,
  interrupt
} from "@langchain/langgraph";
import * as z from "zod";
import { SystemMessage, AIMessage } from "@langchain/core/messages";

import { classifyOrderIntent } from "./nodes/classifyOrderIntent";
import { collectOrderInfo } from "./nodes/collectOrderInfo";
import { fetchOrder } from "./nodes/fetchOrder";

import { orderSchema } from "@/lib/orders";


const orderIntent = z.enum(["cancellation", "shippingDateChange", "itemsChange"])

export type OrderIntent = z.infer<typeof orderIntent>;

const orderflowFields = {
  lookupStatus: z.enum(["not_searched", "found", "not_found"]),
  order: orderSchema.nullable(),
  orderIntent: orderIntent,
  messages: MessagesValue,
  request: z.object({
    orderId: z.string().optional(),
    shippingDate: z.string().optional(),
    customerEmail: z.string().optional()
  }).nullable()
};

export const orderflowSchema = new StateSchema(orderflowFields);
export const orderflowValueSchema = z.object(orderflowFields);

const orderWorkflowBuilder = new StateGraph(orderflowSchema)
  .addNode("classifyOrderIntent", classifyOrderIntent, { ends: ["collectOrderInfo"] })
  .addNode("collectOrderInfo", collectOrderInfo, { ends: ["fetchOrder"] })
  .addNode("fetchOrder", fetchOrder)
  .addEdge(START, "classifyOrderIntent")
  .addEdge("collectOrderInfo", END)


export const orderWorkflow = orderWorkflowBuilder.compile();

export type OrderFlowSchema = typeof orderflowSchema