import { useCallback, useEffect, useState } from 'react';
import type { DependencyEdge } from '../types';

interface Point {
  x: number;
  y: number;
}

interface RenderedEdge {
  id: string;
  from: string;
  to: string;
  path: string;
  isHighlighted: boolean;
  isDimmed: boolean;
}

interface DependencyOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  edges: DependencyEdge[];
  activeSystemKey: string | null;
  layoutKey: string;
}

export function DependencyOverlay({
  containerRef,
  edges,
  activeSystemKey,
  layoutKey,
}: DependencyOverlayProps) {
  const [renderedEdges, setRenderedEdges] = useState<RenderedEdge[]>([]);
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const recompute = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    setSize({
      width: container.scrollWidth,
      height: container.scrollHeight,
    });

    const nodeCenters = new Map<string, { center: Point; rect: DOMRect }>();
    const cards = container.querySelectorAll<HTMLElement>('[data-system-key]');
    cards.forEach((el) => {
      const key = el.dataset.systemKey;
      if (!key || nodeCenters.has(key)) return;
      const rect = el.getBoundingClientRect();
      nodeCenters.set(key, {
        rect,
        center: {
          x: rect.left - containerRect.left + rect.width / 2,
          y: rect.top - containerRect.top + rect.height / 2,
        },
      });
    });

    const next: RenderedEdge[] = [];
    for (const edge of edges) {
      const fromNode = nodeCenters.get(edge.from);
      const toNode = nodeCenters.get(edge.to);
      if (!fromNode || !toNode) continue;

      const x1 = fromNode.center.x;
      const y1 = fromNode.center.y;
      const x2 = toNode.center.x;
      const y2 = toNode.center.y;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const cx = (x1 + x2) / 2 - dy * 0.14;
      const cy = (y1 + y2) / 2 + dx * 0.08;

      const isHighlighted =
        activeSystemKey !== null &&
        (edge.from === activeSystemKey || edge.to === activeSystemKey);
      const isDimmed = activeSystemKey !== null && !isHighlighted;

      next.push({
        id: `${edge.from}->${edge.to}`,
        from: edge.from,
        to: edge.to,
        path: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
        isHighlighted,
        isDimmed,
      });
    }

    setRenderedEdges(next);
  }, [containerRef, edges, activeSystemKey]);

  useEffect(() => {
    const raf = requestAnimationFrame(recompute);
    const container = containerRef.current;
    if (!container) return () => cancelAnimationFrame(raf);

    const observer = new ResizeObserver(() => recompute());
    observer.observe(container);
    window.addEventListener('resize', recompute);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize', recompute);
    };
  }, [recompute, layoutKey, containerRef]);

  if (renderedEdges.length === 0) return null;

  return (
    <svg
      className="dependency-overlay"
      width={size.width}
      height={size.height}
      aria-hidden="true"
    >
      <defs>
        <marker
          id="dep-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="currentColor" />
        </marker>
      </defs>
      {renderedEdges.map((edge) => (
        <path
          key={edge.id}
          d={edge.path}
          className={[
            'dependency-edge',
            edge.isHighlighted ? 'is-highlighted' : '',
            edge.isDimmed ? 'is-dimmed' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          markerEnd="url(#dep-arrow)"
        />
      ))}
    </svg>
  );
}
