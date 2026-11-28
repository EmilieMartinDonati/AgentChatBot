import { ConversationScenario } from "../types";

export const conversation1 = {
  id: "CONV-1",
  description: "The costumer would like to change the delivery date of their order",
   turns: [
    { user: "I'd like to postpone my delivery." },
    { user: "My order number is ORD-123." },
    { user: "alice@example.com" },
    { user: "Next Friday." },
    { user: "Yes, confirm the change." }
  ],
  expected: {
    intent: "order",
    finalStatus: "pending",
    requiredNodes: ["routeAtStart", "collectOrderInfo"],
    forbiddenNodes: ["chatWithUser"],
    expectedToolCalls: ["todo"],
    expectedState: {
      "intent": "order",
      "orderIntent": "changeShippingDate"
    }
  },
  tags: ["happy-path", "order", "multi-turn"]
}
