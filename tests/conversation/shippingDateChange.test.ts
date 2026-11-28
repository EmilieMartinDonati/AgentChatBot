import { vi, describe, it, expect } from "vitest";
import { getModel } from "@/lib/llm";
import { classifyIntent } from "@/supportGraph/nodes/classifyIntent";
import { HumanMessage } from "langchain";
import { ChatSupportState } from "@/supportGraph";

vi.mock("../models", () => ({
  getModel: vi.fn()
}));

it("classifies an order change", async () => {
  vi.mocked(getModel).mockReturnValue({
    withStructuredOutput: vi.fn().mockReturnValue({
      invoke: vi.fn().mockResolvedValue({
        intent: "order_change"
      })
    })
  } as any);

  const result = await classifyIntent({
    messages: [new HumanMessage("I'd like to postpone my delivery.")]
  } as ChatSupportState);

  expect(result.goto).toBe("order");
  expect(result.update).toEqual({
    intent: "order_change"
  });
});