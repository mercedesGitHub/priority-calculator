"use client";

import { useState } from "react";

type Framework = "rice" | "ice" | "moscow" | "weighted";

type MoscowCategory = "must" | "should" | "could" | "wont";

interface RiceItem { name: string; reach: number; impact: number; confidence: number; effort: number; }
interface IceItem { name: string; impact: number; confidence: number; ease: number; }
interface MoscowItem { name: string; category: MoscowCategory; }
interface WeightedItem { name: string; scores: number[]; }

type AnyItem = RiceItem | IceItem | MoscowItem | WeightedItem;

const FRAMEWORKS: Record<Framework, { label: string; description: string; icon: string }> = {
  rice: {
    label: "RICE",
    description: "Reach × Impact × Confidence ÷ Effort",
    icon: "📊",
  },
  ice: {
    label: "ICE",
    description: "Impact × Confidence × Ease",
    icon: "🧊",
  },
  moscow: {
    label: "MoSCoW",
    description: "Must / Should / Could / Won't",
    icon: "🗂️",
  },
  weighted: {
    label: "Weighted Scoring",
    description: "Custom criteria with weights",
    icon: "⚖️",
  },
};

const MOSCOW_LABELS: Record<MoscowCategory, { label: string; color: string }> = {
  must: { label: "Must Have", color: "#EF4444" },
  should: { label: "Should Have", color: "#F59E0B" },
  could: { label: "Could Have", color: "#3B82F6" },
  wont: { label: "Won't Have", color: "#94A3B8" },
};

const DEFAULT_WEIGHTED_CRITERIA = ["Business Value", "User Impact", "Feasibility"];

function calcRice(item: RiceItem) {
  return item.effort === 0 ? 0 : (item.reach * item.impact * (item.confidence / 100)) / item.effort;
}
function calcIce(item: IceItem) {
  return item.impact * item.confidence * item.ease;
}
function calcWeighted(item: WeightedItem, weights: number[]) {
  return item.scores.reduce((sum, s, i) => sum + s * (weights[i] ?? 1), 0);
}

export default function Home() {
  const [framework, setFramework] = useState<Framework | null>(null);
  const [screen, setScreen] = useState<"select" | "input" | "results">("select");
  const [items, setItems] = useState<AnyItem[]>([]);
  const [criteria, setCriteria] = useState<string[]>(DEFAULT_WEIGHTED_CRITERIA);
  const [weights, setWeights] = useState<number[]>([3, 2, 1]);
  const [newCriterion, setNewCriterion] = useState("");

  function startFramework(fw: Framework) {
    setFramework(fw);
    setItems([]);
    setScreen("input");
  }

  function addItem() {
    if (framework === "rice") {
      setItems([...items, { name: "", reach: 0, impact: 0, confidence: 80, effort: 1 } as RiceItem]);
    } else if (framework === "ice") {
      setItems([...items, { name: "", impact: 0, confidence: 0, ease: 0 } as IceItem]);
    } else if (framework === "moscow") {
      setItems([...items, { name: "", category: "must" } as MoscowItem]);
    } else if (framework === "weighted") {
      setItems([...items, { name: "", scores: criteria.map(() => 0) } as WeightedItem]);
    }
  }

  function updateItem(index: number, updates: Partial<AnyItem>) {
    setItems(items.map((item, i) => i === index ? { ...item, ...updates } : item));
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  function addCriterion() {
    if (!newCriterion.trim()) return;
    setCriteria([...criteria, newCriterion.trim()]);
    setWeights([...weights, 1]);
    setItems(items.map(item => ({
      ...item,
      scores: [...(item as WeightedItem).scores, 0],
    })));
    setNewCriterion("");
  }

  function removeCriterion(index: number) {
    setCriteria(criteria.filter((_, i) => i !== index));
    setWeights(weights.filter((_, i) => i !== index));
    setItems(items.map(item => ({
      ...item,
      scores: (item as WeightedItem).scores.filter((_: number, i: number) => i !== index),
    })));
  }

  function getResults() {
    if (framework === "moscow") {
      const order: MoscowCategory[] = ["must", "should", "could", "wont"];
      return [...items].sort((a, b) => {
        const ai = order.indexOf((a as MoscowItem).category);
        const bi = order.indexOf((b as MoscowItem).category);
        return ai - bi;
      });
    }
    return [...items].sort((a, b) => {
      const scoreA = framework === "rice" ? calcRice(a as RiceItem)
        : framework === "ice" ? calcIce(a as IceItem)
        : calcWeighted(a as WeightedItem, weights);
      const scoreB = framework === "rice" ? calcRice(b as RiceItem)
        : framework === "ice" ? calcIce(b as IceItem)
        : calcWeighted(b as WeightedItem, weights);
      return scoreB - scoreA;
    });
  }

  function getScore(item: AnyItem): number {
    if (framework === "rice") return calcRice(item as RiceItem);
    if (framework === "ice") return calcIce(item as IceItem);
    if (framework === "weighted") return calcWeighted(item as WeightedItem, weights);
    return 0;
  }

  const canCalculate = items.length >= 2 && items.every(i => (i as { name: string }).name.trim() !== "");

  // ── SELECT SCREEN ──────────────────────────────────────────────
  if (screen === "select") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12" style={{ background: "var(--bg)" }}>
        <div className="w-full max-w-2xl">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: "var(--font-lora), serif", color: "var(--text)" }}>
              Prioritization Calculator
            </h1>
            <p className="text-base" style={{ color: "var(--muted)" }}>
              Choose a framework to score and rank your features.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(Object.keys(FRAMEWORKS) as Framework[]).map(fw => (
              <button
                key={fw}
                onClick={() => startFramework(fw)}
                className="text-left p-6 rounded-2xl border transition-all hover:shadow-md"
                style={{ background: "var(--card)", borderColor: "var(--border)" }}
              >
                <div className="text-3xl mb-3">{FRAMEWORKS[fw].icon}</div>
                <div className="text-lg font-semibold mb-1" style={{ color: "var(--text)" }}>
                  {FRAMEWORKS[fw].label}
                </div>
                <div className="text-sm" style={{ color: "var(--muted)" }}>
                  {FRAMEWORKS[fw].description}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── INPUT SCREEN ───────────────────────────────────────────────
  if (screen === "input") {
    return (
      <div className="min-h-screen px-4 py-12" style={{ background: "var(--bg)" }}>
        <div className="w-full max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <button onClick={() => setScreen("select")} className="text-sm mb-1 hover:underline" style={{ color: "var(--muted)" }}>
                ← Back
              </button>
              <h2 className="text-2xl font-bold" style={{ fontFamily: "var(--font-lora), serif", color: "var(--text)" }}>
                {FRAMEWORKS[framework!].icon} {FRAMEWORKS[framework!].label} Scoring
              </h2>
            </div>
            <button
              onClick={() => setScreen("results")}
              disabled={!canCalculate}
              className="px-5 py-2 rounded-full text-white text-sm font-semibold transition-opacity"
              style={{ background: "var(--accent)", opacity: canCalculate ? 1 : 0.4, cursor: canCalculate ? "pointer" : "not-allowed" }}
            >
              Calculate →
            </button>
          </div>

          {/* Weighted: criteria config */}
          {framework === "weighted" && (
            <div className="mb-6 p-4 rounded-xl border" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
              <div className="text-sm font-semibold mb-3" style={{ color: "var(--text)" }}>Scoring Criteria & Weights</div>
              <div className="flex flex-col gap-2 mb-3">
                {criteria.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="flex-1 text-sm" style={{ color: "var(--text)" }}>{c}</span>
                    <span className="text-xs" style={{ color: "var(--muted)" }}>Weight:</span>
                    <input
                      type="number" min={1} max={10} value={weights[i]}
                      onChange={e => setWeights(weights.map((w, wi) => wi === i ? Number(e.target.value) : w))}
                      className="w-14 border rounded px-2 py-1 text-sm text-center"
                      style={{ borderColor: "var(--border)", color: "var(--text)" }}
                    />
                    {criteria.length > 1 && (
                      <button onClick={() => removeCriterion(i)} className="text-xs" style={{ color: "var(--muted)" }}>✕</button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text" placeholder="Add criterion..." value={newCriterion}
                  onChange={e => setNewCriterion(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addCriterion()}
                  className="flex-1 border rounded px-3 py-1 text-sm"
                  style={{ borderColor: "var(--border)", color: "var(--text)" }}
                />
                <button onClick={addCriterion} className="px-3 py-1 rounded text-white text-sm" style={{ background: "var(--accent)" }}>
                  Add
                </button>
              </div>
            </div>
          )}

          {/* Items */}
          <div className="flex flex-col gap-4 mb-4">
            {items.map((item, i) => (
              <div key={i} className="p-4 rounded-xl border" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Feature name..."
                    value={(item as { name: string }).name}
                    onChange={e => updateItem(i, { name: e.target.value })}
                    className="flex-1 border-b pb-1 text-sm font-medium bg-transparent outline-none"
                    style={{ borderColor: "var(--border)", color: "var(--text)" }}
                  />
                  <button onClick={() => removeItem(i)} className="text-sm" style={{ color: "var(--muted)" }}>✕</button>
                </div>

                {framework === "rice" && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(["reach", "impact", "confidence", "effort"] as const).map(field => (
                      <div key={field}>
                        <label className="block text-xs mb-1 capitalize" style={{ color: "var(--muted)" }}>
                          {field}{field === "confidence" ? " (%)" : ""}
                        </label>
                        <input
                          type="number" min={0} value={(item as RiceItem)[field]}
                          onChange={e => updateItem(i, { [field]: Number(e.target.value) })}
                          className="w-full border rounded px-2 py-1 text-sm"
                          style={{ borderColor: "var(--border)", color: "var(--text)" }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {framework === "ice" && (
                  <div className="grid grid-cols-3 gap-3">
                    {(["impact", "confidence", "ease"] as const).map(field => (
                      <div key={field}>
                        <label className="block text-xs mb-1 capitalize" style={{ color: "var(--muted)" }}>{field} (1–10)</label>
                        <input
                          type="number" min={1} max={10} value={(item as IceItem)[field]}
                          onChange={e => updateItem(i, { [field]: Number(e.target.value) })}
                          className="w-full border rounded px-2 py-1 text-sm"
                          style={{ borderColor: "var(--border)", color: "var(--text)" }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {framework === "moscow" && (
                  <div className="flex gap-2 flex-wrap">
                    {(["must", "should", "could", "wont"] as MoscowCategory[]).map(cat => {
                      const selected = (item as MoscowItem).category === cat;
                      return (
                        <button
                          key={cat}
                          onClick={() => updateItem(i, { category: cat })}
                          className="px-3 py-1 rounded-full text-xs font-medium border transition-all"
                          style={{
                            background: selected ? MOSCOW_LABELS[cat].color : "transparent",
                            borderColor: MOSCOW_LABELS[cat].color,
                            color: selected ? "#fff" : MOSCOW_LABELS[cat].color,
                          }}
                        >
                          {MOSCOW_LABELS[cat].label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {framework === "weighted" && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {criteria.map((c, ci) => (
                      <div key={ci}>
                        <label className="block text-xs mb-1" style={{ color: "var(--muted)" }}>{c} (1–10)</label>
                        <input
                          type="number" min={1} max={10}
                          value={(item as WeightedItem).scores[ci] ?? 0}
                          onChange={e => {
                            const scores = [...(item as WeightedItem).scores];
                            scores[ci] = Number(e.target.value);
                            updateItem(i, { scores });
                          }}
                          className="w-full border rounded px-2 py-1 text-sm"
                          style={{ borderColor: "var(--border)", color: "var(--text)" }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={addItem}
            className="w-full py-3 rounded-xl border-2 border-dashed text-sm font-medium transition-colors hover:border-blue-400"
            style={{ borderColor: "var(--border)", color: "var(--muted)" }}
          >
            + Add Feature
          </button>

          {items.length > 0 && !canCalculate && (
            <p className="text-xs text-center mt-3" style={{ color: "var(--muted)" }}>
              Add at least 2 features with names to calculate.
            </p>
          )}
        </div>
      </div>
    );
  }

  // ── RESULTS SCREEN ─────────────────────────────────────────────
  const results = getResults();

  if (framework === "moscow") {
    const grouped = (["must", "should", "could", "wont"] as MoscowCategory[]).reduce((acc, cat) => {
      acc[cat] = results.filter(i => (i as MoscowItem).category === cat);
      return acc;
    }, {} as Record<MoscowCategory, AnyItem[]>);

    return (
      <div className="min-h-screen px-4 py-12" style={{ background: "var(--bg)" }}>
        <div className="w-full max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold" style={{ fontFamily: "var(--font-lora), serif", color: "var(--text)" }}>
              🗂️ MoSCoW Results
            </h2>
            <div className="flex gap-2">
              <button onClick={() => setScreen("input")} className="px-4 py-2 rounded-full text-sm border" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                Edit
              </button>
              <button onClick={() => setScreen("select")} className="px-4 py-2 rounded-full text-sm text-white" style={{ background: "var(--accent)" }}>
                Start Over
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(["must", "should", "could", "wont"] as MoscowCategory[]).map(cat => (
              <div key={cat} className="p-4 rounded-xl border" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
                <div className="text-sm font-bold mb-3 flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded-full" style={{ background: MOSCOW_LABELS[cat].color }} />
                  <span style={{ color: MOSCOW_LABELS[cat].color }}>{MOSCOW_LABELS[cat].label}</span>
                </div>
                {grouped[cat].length === 0 ? (
                  <p className="text-xs italic" style={{ color: "var(--muted)" }}>None</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {grouped[cat].map((item, i) => (
                      <li key={i} className="text-sm font-medium" style={{ color: "var(--text)" }}>
                        {(item as MoscowItem).name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const maxScore = Math.max(...results.map(i => getScore(i)), 1);

  return (
    <div className="min-h-screen px-4 py-12" style={{ background: "var(--bg)" }}>
      <div className="w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold" style={{ fontFamily: "var(--font-lora), serif", color: "var(--text)" }}>
            {FRAMEWORKS[framework!].icon} {FRAMEWORKS[framework!].label} Results
          </h2>
          <div className="flex gap-2">
            <button onClick={() => setScreen("input")} className="px-4 py-2 rounded-full text-sm border" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
              Edit
            </button>
            <button onClick={() => setScreen("select")} className="px-4 py-2 rounded-full text-sm text-white" style={{ background: "var(--accent)" }}>
              Start Over
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {results.map((item, i) => {
            const score = getScore(item);
            const pct = Math.round((score / maxScore) * 100);
            const isTop = i === 0;
            return (
              <div
                key={i}
                className="p-4 rounded-xl border"
                style={{
                  background: isTop ? "var(--accent-dark)" : "var(--card)",
                  borderColor: isTop ? "var(--accent-dark)" : "var(--border)",
                  color: isTop ? "#fff" : "var(--text)",
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold" style={{ color: isTop ? "#fff" : "var(--muted)" }}>
                      #{i + 1}
                    </span>
                    <span className="font-medium">{(item as { name: string }).name}</span>
                    {isTop && <span className="text-xs px-2 py-0.5 rounded-full bg-white/20">Top Pick</span>}
                  </div>
                  <span className="font-bold text-sm">{score.toFixed(1)}</span>
                </div>
                <div className="h-2 rounded-full" style={{ background: isTop ? "rgba(255,255,255,0.2)" : "var(--border)" }}>
                  <div
                    className="h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      background: isTop ? "#fff" : "var(--accent)",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
