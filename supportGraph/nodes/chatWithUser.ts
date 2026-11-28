import {
  GraphNode
} from "@langchain/langgraph";

import { AIMessage } from "@langchain/core/messages";

import { ChatSupportSchema, ChatSupportContext } from "..";

import { converseWithUser } from "@/function/conversation";

export const chatWithUser: GraphNode<ChatSupportSchema, ChatSupportContext> = async (state, config) => {

  const messages = state.messages || []

  const history = messages.map((message) => ({
    role: message.getType() === "human" ? "user" : "chat",
    text: message.text,
  }));

  const latestMessage = messages.findLast((message) => message.getType() === "human");
  if (!latestMessage) {
    throw new Error("No user message found");
  }

  const { answer } = await converseWithUser({
    history: history.slice(0, -1),
    orgId: config.context!.orgId,
    message: latestMessage.text,
  });

  // To do later: your current RAG answer.
  return { response: answer, messages: [new AIMessage(answer)] }
}