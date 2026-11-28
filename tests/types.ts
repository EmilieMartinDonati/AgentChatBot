
type Tags = Array<"happy-path" | "order" | "multi-turn" | "change-of-mind" | "tangential-conversation">

export interface ConversationScenario {
  id: string;
  description: string;

  turns: {
    user: string;
    expectedBehavior?: string;
  }[];

  expected: {
    intent: string;
    finalStatus: string;
    requiredNodes: string[];
    forbiddenNodes?: string[];
    expectedToolCalls?: string[];
    expectedState?: Record<string, unknown>;
  };

  tags: Tags
}
