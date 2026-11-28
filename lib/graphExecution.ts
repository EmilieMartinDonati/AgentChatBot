interface GraphExecution {
  node: string;
  timestamp: Date;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  durationMs?: number;
}