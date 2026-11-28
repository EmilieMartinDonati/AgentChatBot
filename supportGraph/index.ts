import { getModel } from "@/lib/llm";
import {
  StateGraph,
  StateSchema,
  MessagesValue,
  GraphNode,
  START,
  END,
  Command,
  MemorySaver
} from "@langchain/langgraph";
import * as z from "zod";

import { orderflowValueSchema } from "./workflows/orderChange";

import { classifyIntent } from "./nodes/classifyIntent";
import { routeAtStart } from "./nodes/routeAtStart";
import { chatWithUser } from "./nodes/chatWithUser";

import { orderWorkflow } from "./workflows/orderChange";


const chatSupportContext = z.object({
    orgId: z.string()
})

const chatSupportSchema = new StateSchema({
    messages: MessagesValue,
    intent: z.enum(["conversation", "order_change"]),
    response: z.string(),
    orderFlow: orderflowValueSchema.nullable()
})


const workflow = new StateGraph(chatSupportSchema, chatSupportContext)
.addNode("routeAtStart", routeAtStart, { ends: ["order", "classifyIntent"]})
.addNode("classifyIntent", classifyIntent, { ends: ["order", "chatWithUser"] })
.addNode("chatWithUser", chatWithUser)
.addNode("order", orderWorkflow)
.addEdge(START, "routeAtStart")
.addEdge("order", END)
.addEdge("chatWithUser", END)

// Reuse the same MemorySaver across hot reloads in dev, otherwise every save erases the conversations
const globalForGraph = globalThis as unknown as { chatMemory?: MemorySaver };

const memory = globalForGraph.chatMemory ?? new MemorySaver();
if (process.env.NODE_ENV !== "production") globalForGraph.chatMemory = memory;

export const chatSupportApp = workflow.compile({ checkpointer: memory });


export type ChatSupportSchema = typeof chatSupportSchema
export type ChatSupportContext = z.infer<typeof chatSupportContext>
export type ChatSupportState = typeof chatSupportSchema.State;