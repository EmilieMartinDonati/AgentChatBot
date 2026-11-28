import type { StateSnapshot } from "@langchain/langgraph";

type Graph = {
  getStateHistory(config: { configurable: Record<string, unknown> }): AsyncIterableIterator<StateSnapshot>;
};

/** Prints the state without the (long) messages, only their count. */
function summarize(values: unknown) {
  const { messages, ...rest } = values as Record<string, unknown>;
  return JSON.stringify({ messages: (messages as unknown[] | undefined)?.length, ...rest }, null, 2);
}

/** Collects the snapshots of the last turn, oldest first. */
async function lastTurnSnapshots(graph: Graph, configurable: Record<string, unknown>) {
  const snapshots: StateSnapshot[] = [];
  for await (const snapshot of graph.getStateHistory({ configurable })) {
    snapshots.push(snapshot);
    if (snapshot.metadata?.source === "input") break; // start of this turn
  }
  return snapshots.reverse();
}

/** Logs the nodes executed during the last turn, the state after each one, and the steps inside subgraphs. */
export async function logLastTurn(graph: Graph, config: { configurable: { thread_id: string } }) {
  const threadId = config.configurable.thread_id;
  const snapshots = await lastTurnSnapshots(graph, { thread_id: threadId });

  for (let i = 0; i < snapshots.length - 1; i++) {
    const node = snapshots[i].next[0];
    if (!node || node === "__start__") continue;

    const ms = Date.parse(snapshots[i + 1].createdAt!) - Date.parse(snapshots[i].createdAt!);
    console.log(`▶ ${node} (${(ms / 1000).toFixed(1)}s)`, summarize(snapshots[i + 1].values));

    // If this node is a subgraph, its own steps are saved under the namespace "<node>:<taskId>"
    const task = snapshots[i].tasks.find((t) => t.name === node);
    if (!task) continue;
    const subSnapshots = await lastTurnSnapshots(graph, { thread_id: threadId, checkpoint_ns: `${node}:${task.id}` });
    for (let j = 0; j < subSnapshots.length - 1; j++) {
      const subNode = subSnapshots[j].next[0];
      if (!subNode || subNode === "__start__") continue;
      console.log(`    ↳ ${node} › ${subNode}`, summarize(subSnapshots[j + 1].values).replaceAll("\n", "\n      "));
    }
  }

  const last = snapshots.at(-1);
  if (last?.next.length) console.log(`⏸ paused before: ${last.next.join(", ")}`);
}