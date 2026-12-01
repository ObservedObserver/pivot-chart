import { useEffect, useEffectEvent, useRef } from 'react';
import type { EmbedOptions, Result } from 'vega-embed';
import type { TopLevelSpec } from 'vega-lite';
import type { DataSource, VisType } from '../common.js';
import type { Scale } from '../lib/scale/inedx.js';

type ChartMark = Exclude<VisType, 'number'>;

interface VegaProps {
  markType: ChartMark;
  dataSource: DataSource;
  x: string;
  y: string;
  xScale?: Scale;
  yScale?: Scale;
}

interface ChartData {
  dataSource: DataSource;
  xDomain: Scale['domain'] | undefined;
  yDomain: Scale['domain'] | undefined;
}

const MARKS = { bar: 'bar', line: 'line', scatter: 'point' } as const;
const DATASET = 'pivotData';
const X_DOMAIN = 'pivotXDomain';
const Y_DOMAIN = 'pivotYDomain';
const EMBED_OPTIONS = { actions: false, renderer: 'svg' } satisfies EmbedOptions;

function copyRows(dataSource: DataSource): DataSource {
  // Vega adds tuple metadata to its input objects.
  return dataSource.map(record => ({ ...record }));
}

function VegaChart({ markType, dataSource, x, y, xScale, yScale }: VegaProps) {
  const container = useRef<HTMLDivElement>(null);
  const pendingChart = useRef<Promise<{ result: Result; data: ChartData } | undefined>>(undefined);
  const xDomain = xScale?.domain ?? undefined;
  const yDomain = yScale?.domain ?? undefined;
  const hasXDomain = xDomain !== undefined;
  const hasYDomain = yDomain !== undefined;
  const readData = useEffectEvent((): ChartData => ({ dataSource, xDomain, yDomain }));

  useEffect(() => {
    const host = container.current;
    if (!host) return;

    // Give each embed its own element so a pending embed cannot replace a newer chart.
    const target = host.ownerDocument.createElement('div');
    host.append(target);
    const data = readData();
    const spec: TopLevelSpec = {
      $schema: 'https://vega.github.io/schema/vega-lite/v6.json',
      data: { name: DATASET, values: copyRows(data.dataSource) },
      mark: MARKS[markType],
      height: 200,
      params: [
        ...(hasXDomain ? [{ name: X_DOMAIN, value: data.xDomain }] : []),
        ...(hasYDomain ? [{ name: Y_DOMAIN, value: data.yDomain }] : []),
      ],
      encoding: {
        x: {
          type: markType === 'scatter' ? 'quantitative' : 'nominal',
          field: x,
          scale: hasXDomain ? { domain: { expr: X_DOMAIN } } : undefined,
        },
        y: {
          type: 'quantitative',
          field: y,
          scale: hasYDomain ? { domain: { expr: Y_DOMAIN } } : undefined,
        },
      },
    };

    let disposed = false;
    let result: Result | undefined;
    pendingChart.current = import('vega-embed').then(async ({ default: embed }) => {
      if (disposed) return;
      const embedded = await embed(target, spec, EMBED_OPTIONS);
      if (disposed) {
        embedded.finalize();
        return;
      }
      result = embedded;
      return { result, data };
    }).catch((error: unknown): undefined => {
      if (!disposed) console.error('Failed to render pivot chart.', error);
      return undefined;
    });

    return () => {
      disposed = true;
      pendingChart.current = undefined;
      result?.finalize();
      target.remove();
    };
  }, [markType, x, y, hasXDomain, hasYDomain]);

  // Queue data changes behind both the embed and any update already running.
  // A changed chart definition also cancels queued updates for the old view.
  useEffect(() => {
    let active = true;
    pendingChart.current = pendingChart.current?.then(async chart => {
      if (!active || !chart) return chart;

      const { result, data } = chart;
      if (data.dataSource === dataSource && data.xDomain === xDomain && data.yDomain === yDomain) {
        return chart;
      }

      try {
        if (data.dataSource !== dataSource) {
          result.view.data(DATASET, copyRows(dataSource));
        }
        if (xDomain !== undefined) result.view.signal(X_DOMAIN, xDomain);
        if (yDomain !== undefined) result.view.signal(Y_DOMAIN, yDomain);
        await result.view.runAsync();
        return { result, data: { dataSource, xDomain, yDomain } };
      } catch (error) {
        if (active) console.error('Failed to update pivot chart.', error);
        return chart;
      }
    });

    return () => {
      active = false;
    };
  }, [dataSource, xDomain, yDomain, markType, x, y]);

  return <div ref={container} />;
}

export default VegaChart;
