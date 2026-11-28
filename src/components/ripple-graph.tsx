"use client";

import "@xyflow/react/dist/style.css";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type ReactFlowInstance,
} from "@xyflow/react";
import { Avatar, Badge, EmptyState, LinkButton, cn } from "./ui";
import { useTheme } from "./theme";
import { buildRippleGraph, type ConnectionRow, type ProfileLite, type RippleNode } from "@/lib/ripple";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@/lib/constants";

type PersonData = RippleNode & { dim: boolean };

function PersonNode({ data, selected }: NodeProps<Node<PersonData>>) {
  return (
    <div
      className={cn(
        "flex w-[180px] items-center gap-2.5 rounded-2xl border bg-surface px-3 py-2.5 shadow-[0_4px_14px_-4px_rgb(17_18_20/0.12)] transition-[opacity,box-shadow,border-color,transform] duration-200 hover:-translate-y-0.5",
        data.isViewer ? "border-accent ring-4 ring-accent/15" : "border-line",
        selected && "border-ink shadow-[0_14px_30px_-10px_rgb(17_18_20/0.35)]",
        data.dim && "opacity-25",
      )}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-accent-mid" />
      <Avatar name={data.label} hue={data.hue} size={30} />
      <div className="min-w-0">
        <p className="truncate text-[13.5px] font-semibold text-ink">{data.label}</p>
        <p className="text-[12px] text-secondary">
          Helped {data.helped}, was helped {data.received}
        </p>
        {data.isDemo ? <p className="text-[11px] font-medium text-warning">Demo</p> : null}
      </div>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-accent" />
    </div>
  );
}

const nodeTypes = { person: PersonNode };

export function RippleGraph({ rows, profiles, viewerId }: { rows: ConnectionRow[]; profiles: ProfileLite[]; viewerId: string }) {
  const profileMap = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);
  const [category, setCategory] = useState<Category | "all">("all");
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [includeDemo, setIncludeDemo] = useState(true);
  const [rootId, setRootId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [flow, setFlow] = useState<ReactFlowInstance<Node<PersonData>, Edge> | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const MOSS = theme === "dark" ? "#a78bfa" : "#2563eb";
  const SAGE = theme === "dark" ? "rgba(167,139,250,0.45)" : "#a9c1fb";

  useEffect(() => {
    const el = canvasRef.current;
    if (!flow || !el) return;
    const fit = () => flow.fitView({ padding: 0.12, maxZoom: 1.15 });
    const raf = requestAnimationFrame(fit);
    const ro = new ResizeObserver(() => fit());
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [flow, category, scope, includeDemo, rootId]);

  const graph = useMemo(
    () => buildRippleGraph(rows, profileMap, viewerId, { category, includeDemo, rootId, focusUserId: scope === "mine" ? viewerId : null }),
    [rows, profileMap, viewerId, category, includeDemo, rootId, scope],
  );
  const hasDemo = profiles.some((p) => p.is_demo);

  const focus = hovered ?? selected;
  const neighbours = useMemo(() => {
    if (!focus) return null;
    const s = new Set([focus]);
    graph.edges.forEach((e) => {
      if (e.source === focus) s.add(e.target);
      if (e.target === focus) s.add(e.source);
    });
    return s;
  }, [focus, graph.edges]);

  const nodes: Node<PersonData>[] = graph.nodes.map((n) => ({
    id: n.id,
    type: "person",
    position: { x: n.x, y: n.y },
    data: { ...n, dim: neighbours ? !neighbours.has(n.id) : false },
    selected: n.id === selected,
  }));
  const edges: Edge[] = graph.edges.map((e) => {
    const active = !focus || e.source === focus || e.target === focus;
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      animated: e.paidForward,
      style: {
        stroke: e.paidForward ? MOSS : SAGE,
        strokeWidth: e.paidForward ? 2.2 : 1.6,
        strokeDasharray: e.paidForward ? undefined : "5 4",
        opacity: active ? 1 : 0.12,
      },
      markerEnd: { type: MarkerType.ArrowClosed, color: e.paidForward ? MOSS : SAGE, width: 14, height: 14 },
    };
  });

  const selectedNode = graph.nodes.find((n) => n.id === selected) ?? null;
  const selectedEdges = selected ? graph.edges.filter((e) => e.source === selected || e.target === selected) : [];
  const chains = graph.chains.filter((c) => c.links > 1);
  const nameOf = (id: string) => graph.nodes.find((n) => n.id === id)?.label ?? "a member";

  const toggleBtn = (on: boolean) =>
    cn("h-8 rounded-full px-3.5 text-[13.5px] font-medium transition-colors", on ? "bg-ink text-on-fg" : "text-secondary hover:bg-ink/5 hover:text-ink");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <div className="relative flex items-center gap-1 rounded-full glass p-1" role="group" aria-label="Whose ripples">
          {(["all", "mine"] as const).map((s) => (
            <button
              key={s}
              aria-pressed={scope === s}
              onClick={() => {
                setScope(s);
                setRootId(null);
              }}
              className={toggleBtn(scope === s)}
            >
              {s === "all" ? "Everyone" : "Chains you are in"}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-[13.5px] font-medium text-secondary">
          <span className="sr-only">Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category | "all")}
            className="field-input min-h-10! w-auto rounded-full! py-1.5! text-[14px]!"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
        {hasDemo ? (
          <label className="relative flex cursor-pointer items-center gap-2 rounded-full glass px-3.5 py-2 text-[13.5px] font-medium">
            <input type="checkbox" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            Include demo data
          </label>
        ) : null}
        {rootId ? (
          <button onClick={() => setRootId(null)} className="text-[13.5px] font-medium text-accent-ink hover:underline">
            Show all chains again
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div ref={canvasRef} className="relative h-[460px] overflow-hidden rounded-[24px] glass sm:h-[600px]">
          {graph.edges.length === 0 ? (
            <div className="flex h-full items-center justify-center bg-surface p-6">
              <EmptyState
                className="border-0"
                art="pebble"
                artLabel="A pebble waiting to be dropped"
                title={scope === "mine" ? "Your ripple starts with one act of help" : "Nothing finished yet"}
                description="When a request is done and both people confirm it, a line appears here. If the person who was helped helps someone else, the line keeps going."
                action={<LinkButton href="/requests">Find someone to help</LinkButton>}
              />
            </div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.22, maxZoom: 1.15 }}
              minZoom={0.2}
              maxZoom={2}
              nodesDraggable
              nodesConnectable={false}
              onNodeClick={(_, n) => setSelected((s) => (s === n.id ? null : n.id))}
              onNodeMouseEnter={(_, n) => setHovered(n.id)}
              onNodeMouseLeave={() => setHovered(null)}
              onPaneClick={() => setSelected(null)}
              onInit={(instance) => setFlow(instance)}
              proOptions={{ hideAttribution: true }}
            >
              <Background variant={BackgroundVariant.Dots} gap={20} size={1.1} />
              <Controls showInteractive={false} position="bottom-left" />
              <MiniMap
                pannable
                zoomable
                style={{ width: 150, height: 96 }}
                className="!hidden overflow-hidden !rounded-xl !border !border-line sm:!block"
                nodeColor={(n) => ((n.data as PersonData).isViewer ? MOSS : SAGE)}
                maskColor={theme === "dark" ? "rgba(7,7,10,0.65)" : "rgba(250,250,250,0.7)"}
                bgColor={theme === "dark" ? "#17171f" : "#f4f4f5"}
              />
            </ReactFlow>
          )}
          <p className="pointer-events-none absolute top-3 right-3 flex items-center gap-3 rounded-full border border-line bg-surface/90 px-3 py-1.5 text-[12.5px] text-secondary backdrop-blur">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="w-5 border-t-2 border-dashed border-accent-mid" /> Helped
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="w-5 border-t-2 border-accent" /> Passed on
            </span>
          </p>
        </div>

        <aside className="space-y-4">
          <section className="relative rounded-[20px] glass p-5">
            <h2 className="text-[17px] font-semibold">{selectedNode ? selectedNode.label : "How to read the map"}</h2>
            {selectedNode ? (
              <div className="mt-3">
                <div className="flex items-center gap-3">
                  <Avatar name={selectedNode.label} hue={selectedNode.hue} size={38} />
                  <div>
                    <p className="text-[19px] font-semibold">{selectedNode.label}</p>
                    {selectedNode.isDemo ? <Badge tone="amber">demo data</Badge> : null}
                  </div>
                </div>
                <p className="mt-3 text-[14px] text-secondary">
                  Helped {selectedNode.helped} times, was helped {selectedNode.received} times
                </p>
                <ul className="mt-3 space-y-1.5 text-[14px]">
                  {selectedEdges.slice(0, 8).map((e) => {
                    const out = e.source === selectedNode.id;
                    return (
                      <li key={e.id}>
                        {out ? "Helped " : "Was helped by "}{nameOf(out ? e.target : e.source)}
                        <span className="text-muted">{e.category ? ` · ${CATEGORY_LABELS[e.category].toLowerCase()}` : ""}</span>
                      </li>
                    );
                  })}
                </ul>
                {!selectedNode.isHidden && !selectedNode.isViewer ? (
                  <Link href={`/profile/${selectedNode.id}`} className="link mt-3 inline-block text-[14px]">
                    View profile
                  </Link>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-[14px] leading-relaxed text-muted">
                Each box is a person. Each arrow is a finished, confirmed piece of help. Darker arrows mean the helper had been helped
                first. Hover to light up someone&apos;s links, click for details, scroll to zoom, drag to move around.
              </p>
            )}
          </section>

          <section className="relative rounded-[20px] glass p-5">
            <h2 className="text-[17px] font-semibold">Chains ({chains.length})</h2>
            <ul className="mt-3 space-y-1.5">
              {chains.length === 0 ? <li className="text-[14px] text-muted">No one has passed it on yet.</li> : null}
              {chains.slice(0, 8).map((c) => (
                <li key={c.rootId}>
                  <button
                    onClick={() => setRootId((r) => (r === c.rootId ? null : c.rootId))}
                    aria-pressed={rootId === c.rootId}
                    className={cn(
                      "w-full rounded-xl px-3 py-2.5 text-left text-[13.5px] ring-1 transition-all ring-inset",
                      rootId === c.rootId ? "bg-accent-soft text-accent-ink ring-2 ring-accent" : "bg-surface ring-line hover:bg-canvas",
                    )}
                  >
                    Started by <span className="font-semibold">{nameOf(c.startedBy)}</span>
                    <span className="block text-[12.5px] text-secondary">
                      {c.links} acts of help, {c.people} people
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["People on the map", graph.stats.people],
          ["Acts of help", graph.stats.acts],
          ["Chains of two or more", graph.stats.chains],
          ["Longest chain", graph.stats.longestChain],
        ].map(([k, v]) => (
          <div key={k as string} className="relative rounded-[20px] glass p-4">
            <dt className="text-[13px] font-medium text-secondary">{k}</dt>
            <dd className="mt-2 font-display text-[30px] leading-none font-bold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {graph.stats.demoNodes > 0 ? (
        <p className="text-[13.5px] text-secondary">
          {graph.stats.demoNodes} people here are demo accounts from the seed script. Untick &ldquo;include demo data&rdquo; to hide them.
        </p>
      ) : null}
    </div>
  );
}
