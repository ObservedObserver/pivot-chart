import { useMemo, useEffect, useEffectEvent, type ReactNode } from 'react';
import type { NestTree, VisType } from './common.js';
import { transTree2LeafPathList, labelHighlightNode } from './utils.js';
import { cloneNestTree, useRenderNestTree } from './nestTree.js';
import ExpandButton from './components/expandButton.js';
import { StyledTable } from './components/styledTable.js';
import { getTheme } from './theme.js';
const theme = getTheme();
const noHighlightedPaths: any[][] = [];

interface LeftNestGridProps {
  data: NestTree;
  visType: VisType;
  depth: number;
  defaultExpandedDepth: number;
  onExpandChange?: (lpList: string[][], nestTree: NestTree) => void;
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
  leftRowNumber: number,
  rows: ReactNode[],
  showAggregatedNode: boolean,
  callback: (path: number[]) => void
) {
  if (tree.expanded && tree.children && tree.children.length > 0) {
    rows.push(
      <tr key={`${tree.path.join("-")}-${tree.id}`}>
        <th
          className={tree.isHighlight ? "highlight" : undefined}
          rowSpan={getExpandedChildSize(tree)}
          onClick={() => {
            callback(tree.path);
          }}
        >
          <ExpandButton type={tree.expanded ? "minus" : "plus"} />
          &nbsp;{tree.id}
        </th>
        {showAggregatedNode && (
          <th colSpan={leftRowNumber}>
            {tree.id}
            {theme.summary.label}
          </th>
        )}
      </tr>
    );
    for (let child of tree.children) {
      dfsRender(child, leftRowNumber - 1, rows, showAggregatedNode, callback);
    }
  } else {
    rows.push(
      <tr key={`${tree.path.join("-")}-${tree.id}`}>
        <th
          className={tree.isHighlight ? "highlight" : undefined}
          colSpan={leftRowNumber + 1}
          onClick={() => {
            callback(tree.path);
          }}
        >
          {tree.children && tree.children.length > 0 && (
            <ExpandButton type={tree.expanded ? "minus" : "plus"} />
          )}
          &nbsp;{tree.id}
        </th>
      </tr>
    );
  }
}

const LeftNestGrid = (props: LeftNestGridProps) => {
  const {
    data,
    depth,
    onExpandChange,
    visType,
    defaultExpandedDepth,
    showAggregatedNode,
    highlightPathList = noHighlightedPaths
  } = props;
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

  useEffect(() => {
    notifyExpandChange(transTree2LeafPathList(nestTree, showAggregatedNode));
  }, [nestTree, showAggregatedNode]);

  const renderTree = useMemo<ReactNode[]>(() => {
    const rows: ReactNode[] = [];
    dfsRender(highlightedTree, depth, rows, showAggregatedNode, repaint);
    return rows;
  }, [highlightedTree, depth, repaint, showAggregatedNode]);

  return (
    <div>
      <StyledTable>
        <thead className={visType === "number" ? undefined : "vis"}>
          {renderTree}
        </thead>
      </StyledTable>
    </div>
  );
};

export default LeftNestGrid;
