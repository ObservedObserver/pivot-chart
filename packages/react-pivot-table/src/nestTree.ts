import { useCallback, useState } from 'react';
import { Immer } from 'immer';
import type { NestTree } from './common.js';

const { produce } = new Immer({ autoFreeze: false });

function createRenderNestTree(
  tree: NestTree,
  expandedDepth: number,
  depth = 0,
  path = tree.path?.slice() ?? [],
  valuePath = tree.valuePath?.slice() ?? []
): NestTree {
  const renderTree = {
    ...tree,
    path,
    valuePath,
    expanded: depth < expandedDepth,
    isHighlight: false
  };

  if (tree.children) {
    renderTree.children = tree.children.map((child, index) =>
      createRenderNestTree(child, expandedDepth, depth + 1, [...path, index], [...valuePath, index])
    );
  }

  return renderTree;
}

export function toggleNestTreeExpansion(tree: NestTree, path: number[]): NestTree {
  return produce(tree, draft => {
    let node = draft;
    for (const index of path) node = node.children[index];
    node.expanded = !node.expanded;
  });
}

export function useRenderNestTree(data: NestTree, expandedDepth: number) {
  let [state, setState] = useState(() => ({
    data,
    expandedDepth,
    tree: createRenderNestTree(data, expandedDepth)
  }));

  if (data !== state.data || expandedDepth !== state.expandedDepth) {
    state = { data, expandedDepth, tree: createRenderNestTree(data, expandedDepth) };
    setState(state);
  }

  const repaint = useCallback((path: number[]) => {
    setState(current => ({ ...current, tree: toggleNestTreeExpansion(current.tree, path) }));
  }, []);

  return { nestTree: state.tree, repaint };
}

export function cloneNestTree(tree: NestTree): NestTree {
  if (!tree.children) return { ...tree };
  return { ...tree, children: tree.children.map(cloneNestTree) };
}
