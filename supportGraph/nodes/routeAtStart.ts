import {
  GraphNode,
  Command
} from "@langchain/langgraph";

import { ChatSupportSchema, ChatSupportState } from "../index"

// ============================================================================
// ROUTING AT THE START OF EACH TURN
// ============================================================================

export const routeAtStart: GraphNode<ChatSupportSchema> = async ( state: ChatSupportState) => {
  // - orderFlow not null: an order change is in progress, go straight to collectOrderInfo.
  // - otherwise: go to classifyIntent.
  const orderFlow = state.orderFlow
  const nextStep = orderFlow ? "collectOrderInfo" : "classifyIntent"

  return new Command({
    goto: nextStep
  })
}