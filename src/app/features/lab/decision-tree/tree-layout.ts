import { TreeNode } from '../model/edu-types';

export interface PlacedNode {
  readonly node: TreeNode;
  readonly x: number;
  readonly y: number;
}

export const TREE_DX = 42;
export const TREE_DY = 66;
export const TREE_LEFT = 120;
export const TREE_TOP = 30;

/**
 * Coloca el árbol completo de la traza: hojas en orden de recorrido
 * (izquierda → derecha = orden del for) y cada padre centrado sobre sus hijos.
 * Las posiciones no cambian al avanzar, para que el árbol no «salte».
 */
export function layoutTree(nodes: readonly TreeNode[]): { placed: PlacedNode[]; width: number; height: number } {
  const children = new Map<string, TreeNode[]>();
  for (const n of nodes) {
    if (n.parent === null) continue;
    const list = children.get(n.parent) ?? [];
    list.push(n);
    children.set(n.parent, list);
  }
  for (const list of children.values()) list.sort((a, b) => (a.mesa ?? 0) - (b.mesa ?? 0));

  const xs = new Map<string, number>();
  let leaf = 0;
  const visit = (n: TreeNode): number => {
    const kids = children.get(n.id) ?? [];
    const x = kids.length ? kids.map(visit).reduce((a, b) => a + b, 0) / kids.length : leaf++;
    xs.set(n.id, x);
    return x;
  };
  const root = nodes.find((n) => n.parent === null);
  if (root) visit(root);

  const maxDepth = Math.max(0, ...nodes.map((n) => n.depth));
  const placed = nodes.map((node) => ({
    node,
    x: TREE_LEFT + (xs.get(node.id) ?? 0) * TREE_DX,
    y: TREE_TOP + node.depth * TREE_DY,
  }));
  return {
    placed,
    width: TREE_LEFT + Math.max(1, leaf) * TREE_DX + 20,
    height: TREE_TOP + maxDepth * TREE_DY + 40,
  };
}
