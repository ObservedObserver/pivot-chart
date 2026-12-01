import { useMemo, useEffect, useEffectEvent, useLayoutEffect, useRef, type ReactNode } from 'react';
import { transTree2LeafPathList, labelHighlightNode } from './utils.js';
import { cloneNestTree, useRenderNestTree } from './nestTree.js';
import type { NestTree, Measure } from './common.js';
import ExpandButton from './components/expandButton.js';
import { getTheme } from './theme.js';

const theme = getTheme();
const noHighlightedPaths: any[][] = [];

interface TopNestGridProps {
  data: NestTree;
  depth: number;
  measures: Measure[];
  onSizeChange?: (width: number, height: number) => void;
  onExpandChange?: (lpList: string[][], nestTree: NestTree) => void;
  defaultExpandedDepth: number;
  showAggregatedNode?: boolean;
  highlightPathList?: any[][];
}

function getExpandedChildSize(tree: NestTree): number {
  // todo: cache
  let size = 1;
  if (tree.expanded && tree.children && tree.children.length > 0) {
    for (let child of tree.children) {
      size += getExpandedChildSize(child);
    }
  }
  return size;
}

function dfsRender(
  tree: NestTree,
  measures: Measure[],
  depth: number,
  rows: ReactNode[][],
  showAggregatedNode: boolean,
  callback: (path: number[]) => void
) {
  if (tree.expanded && tree.children && tree.children.length > 0) {
    if (showAggregatedNode) {
      rows[depth].push(
        <th
          key={`${tree.path.join("-")}-${tree.id}-total`}
          colSpan={measures.length}
          rowSpan={rows.length - depth - 1}
        >
          {tree.id}{theme.summary.label}
        </th>
      );
      measures.forEach(mea => {
        rows[rows.length - 1].push(<th key={`${tree.path.join("-")}-${tree.id}-${mea.id}`} style={{ minWidth: `${mea.minWidth}px` }}>{mea.name}</th>);
      });
    }
    
    rows[depth].push(
      <th
        key={`${tree.path.join("-")}-${tree.id}`}
        onClick={() => {
          callback(tree.path);
        }}
        colSpan={(measures.length || 1) * (getExpandedChildSize(tree) - 1)}
        className={tree.isHighlight ? 'highlight' : undefined}
      >
        <ExpandButton type={tree.expanded ? "minus" : "plus"} />
        &nbsp;
        {tree.id}
      </th>
    );
    for (let child of tree.children) {
      dfsRender(child, measures, depth + 1, rows, showAggregatedNode, callback);
    }
  } else {
    rows[depth].push(
      <th
        key={`${tree.path.join("-")}-${tree.id}`}
        colSpan={(measures.length || 1) * getExpandedChildSize(tree)}
        rowSpan={rows.length - depth - 1}
        onClick={() => {
          callback(tree.path);
        }}
        className={tree.isHighlight ? 'highlight' : undefined}
      >
        { tree.children && tree.children.length > 0 && <ExpandButton type={tree.expanded ? 'minus' : 'plus'} /> }
        &nbsp;{tree.id}
      </th>
    );
    measures.forEach(mea => {
      rows[rows.length - 1].push(
        <th key={`${tree.path.join("-")}-${tree.id}-${mea.id}`} style={{ minWidth: `${mea.minWidth}px` }}>{mea.name}</th>
      );
    });
  }
}

const TopNestGrid = (props: TopNestGridProps) => {
  const {
    data,
    depth,
    measures,
    onSizeChange,
    onExpandChange,
    defaultExpandedDepth,
    showAggregatedNode,
    highlightPathList = noHighlightedPaths
  } = props;
  const container = useRef<HTMLTableSectionElement>(null);
  const { nestTree, repaint } = useRenderNestTree(data, defaultExpandedDepth);
  const highlightedTree = useMemo(() => {
    if (highlightPathList.length === 0) return nestTree;
    const tree = cloneNestTree(nestTree);
    highlightPathList.forEach(path => labelHighlightNode(tree, [], path, 0));
    return tree;
  }, [nestTree, highlightPathList]);
  const notifyExpandChange = useEffectEvent((paths: string[][]) => {
    onExpandChange?.(paths, highlightedTree);
  });
  const notifySizeChange = useEffectEvent((header: HTMLTableSectionElement) => {
    onSizeChange?.(header.offsetWidth, header.offsetHeight);
  });

  const renderTree = useMemo<ReactNode[][]>(() => {
    const rows = Array.from({ length: depth + 2 }, (): ReactNode[] => []);
    dfsRender(highlightedTree, measures, 0, rows, showAggregatedNode, repaint);
    return rows;
  }, [highlightedTree, depth, repaint, measures, showAggregatedNode]);

  useEffect(() => {
    notifyExpandChange(transTree2LeafPathList(nestTree, showAggregatedNode));
  }, [nestTree, showAggregatedNode]);

  useLayoutEffect(() => {
    const header = container.current;
    if (!header) return;

    notifySizeChange(header);
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => notifySizeChange(header));
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  return (
    <thead ref={container} style={{ border: "1px solid #000" }}>
      {renderTree.map((row, index) => (
        <tr key={`row-${index}`}>{row}</tr>
      ))}
    </thead>
  );
};

export default TopNestGrid;
