import type { Category } from "./constants";

export type ConnectionRow = {
  id: string;
  helper_id: string;
  recipient_id: string;
  parent_id: string | null;
  root_id: string;
  depth: number;
  category: Category | null;
  created_at: string;
};

export type ProfileLite = {
  id: string;
  display_name: string;
  avatar_hue: number;
  is_demo: boolean;
};

export type RippleNode = {
  id: string;
  label: string;
  hue: number;
  isDemo: boolean;
  isHidden: boolean;
  isViewer: boolean;
  helped: number;
  received: number;
  layer: number;
  x: number;
  y: number;
};

export type RippleEdge = {
  id: string;
  source: string;
  target: string;
  category: Category | null;
  depth: number;
  rootId: string;
  createdAt: string;
  paidForward: boolean;
};

export type RippleChain = {
  rootId: string;
  links: number;
  people: number;
  maxDepth: number;
  startedBy: string;
  startedAt: string;
};

export type RippleGraph = {
  nodes: RippleNode[];
  edges: RippleEdge[];
  chains: RippleChain[];
  stats: { people: number; acts: number; chains: number; longestChain: number; demoNodes: number };
};

export type RippleFilter = {
  category?: Category | "all";
  focusUserId?: string | null;
  rootId?: string | null;
  includeDemo?: boolean;
};

export const LAYER_GAP_X = 236;
export const ROW_GAP_Y = 86;

export function filterConnections(
  rows: ConnectionRow[],
  profiles: Map<string, ProfileLite>,
  filter: RippleFilter = {},
): ConnectionRow[] {
  let out = rows;
  if (filter.includeDemo === false) {
    out = out.filter((c) => !profiles.get(c.helper_id)?.is_demo && !profiles.get(c.recipient_id)?.is_demo);
  }
  if (filter.category && filter.category !== "all") {
    out = out.filter((c) => c.category === filter.category);
  }
  if (filter.rootId) {
    out = out.filter((c) => c.root_id === filter.rootId);
  }
  if (filter.focusUserId) {
    const roots = new Set(
      out
        .filter((c) => c.helper_id === filter.focusUserId || c.recipient_id === filter.focusUserId)
        .map((c) => c.root_id),
    );
    out = out.filter((c) => roots.has(c.root_id));
  }
  return out;
}

export function buildRippleGraph(
  rows: ConnectionRow[],
  profiles: Map<string, ProfileLite>,
  viewerId: string | null,
  filter: RippleFilter = {},
): RippleGraph {
  const conns = [...filterConnections(rows, profiles, filter)].sort(
    (a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id),
  );

  const nodeMap = new Map<string, Omit<RippleNode, "x" | "y">>();
  const ensure = (id: string, layer: number) => {
    const p = profiles.get(id);
    const existing = nodeMap.get(id);
    if (existing) {
      existing.layer = Math.min(existing.layer, layer);
      return existing;
    }
    const node = {
      id,
      label: id === viewerId ? "You" : p ? p.display_name : "Community member",
      hue: p?.avatar_hue ?? 150,
      isDemo: p?.is_demo ?? false,
      isHidden: !p,
      isViewer: id === viewerId,
      helped: 0,
      received: 0,
      layer,
    };
    nodeMap.set(id, node);
    return node;
  };

  const edges: RippleEdge[] = conns.map((c) => {
    ensure(c.helper_id, c.depth).helped += 1;
    ensure(c.recipient_id, c.depth + 1).received += 1;
    return {
      id: c.id,
      source: c.helper_id,
      target: c.recipient_id,
      category: c.category,
      depth: c.depth,
      rootId: c.root_id,
      createdAt: c.created_at,
      paidForward: c.parent_id !== null,
    };
  });

  const chainMap = new Map<string, RippleChain & { members: Set<string> }>();
  for (const c of conns) {
    let chain = chainMap.get(c.root_id);
    if (!chain) {
      const root = conns.find((x) => x.id === c.root_id) ?? c;
      chain = {
        rootId: c.root_id,
        links: 0,
        people: 0,
        maxDepth: 0,
        startedBy: root.helper_id,
        startedAt: root.created_at,
        members: new Set(),
      };
      chainMap.set(c.root_id, chain);
    }
    chain.links += 1;
    chain.maxDepth = Math.max(chain.maxDepth, c.depth);
    chain.members.add(c.helper_id).add(c.recipient_id);
  }
  const chains: RippleChain[] = [...chainMap.values()]
    .map(({ members, ...rest }) => ({ ...rest, people: members.size }))
    .sort((a, b) => b.links - a.links || a.startedAt.localeCompare(b.startedAt));

  const chainOrder = new Map(chains.map((ch, i) => [ch.rootId, i]));
  const firstChain = new Map<string, number>();
  for (const c of conns) {
    for (const id of [c.helper_id, c.recipient_id]) {
      if (!firstChain.has(id)) firstChain.set(id, chainOrder.get(c.root_id) ?? 0);
    }
  }
  const byLayer = new Map<number, Omit<RippleNode, "x" | "y">[]>();
  for (const n of nodeMap.values()) {
    const list = byLayer.get(n.layer) ?? [];
    list.push(n);
    byLayer.set(n.layer, list);
  }
  const nodes: RippleNode[] = [];
  for (const [layer, list] of [...byLayer.entries()].sort((a, b) => a[0] - b[0])) {
    list.sort((a, b) => (firstChain.get(a.id) ?? 0) - (firstChain.get(b.id) ?? 0) || a.id.localeCompare(b.id));
    const offset = ((list.length - 1) * ROW_GAP_Y) / 2;
    list.forEach((n, i) => nodes.push({ ...n, x: layer * LAYER_GAP_X, y: i * ROW_GAP_Y - offset }));
  }

  return {
    nodes,
    edges,
    chains,
    stats: {
      people: nodes.length,
      acts: edges.length,
      chains: chains.filter((c) => c.links > 1).length,
      longestChain: chains.reduce((m, c) => Math.max(m, c.maxDepth + 1), 0),
      demoNodes: nodes.filter((n) => n.isDemo).length,
    },
  };
}
