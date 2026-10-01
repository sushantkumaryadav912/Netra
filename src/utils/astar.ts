import type {
  NavigationGraph,
  GraphNode,
  GraphEdge,
  Route,
  RouteWaypoint,
  Position,
} from '@/src/types';

function heuristic(a: Position, b: Position): number {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
}

function buildAdjacencyList(graph: NavigationGraph): Map<string, { node: string; distance: number }[]> {
  const adj = new Map<string, { node: string; distance: number }[]>();
  for (const node of graph.nodes) {
    adj.set(node.id, []);
  }
  for (const edge of graph.edges) {
    adj.get(edge.from)?.push({ node: edge.to, distance: edge.distance });
    adj.get(edge.to)?.push({ node: edge.from, distance: edge.distance });
  }
  return adj;
}

function reconstructPath(
  cameFrom: Map<string, string | null>,
  current: string,
  nodes: Map<string, GraphNode>
): RouteWaypoint[] {
  const path: RouteWaypoint[] = [];
  let node: string | null = current;
  while (node) {
    const n = nodes.get(node);
    if (n) {
      path.unshift({
        nodeId: n.id,
        label: n.label || n.id,
        position: n.position,
      });
    }
    node = cameFrom.get(node) || null;
  }
  return path;
}

export function findRoute(
  graph: NavigationGraph,
  startNodeId: string,
  endNodeId: string
): Route | null {
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const startNode = nodes.get(startNodeId);
  const endNode = nodes.get(endNodeId);

  if (!startNode || !endNode) return null;

  const adj = buildAdjacencyList(graph);
  const openSet = new Set<string>([startNodeId]);
  const cameFrom = new Map<string, string | null>();
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();

  for (const node of graph.nodes) {
    gScore.set(node.id, Infinity);
    fScore.set(node.id, Infinity);
  }
  gScore.set(startNodeId, 0);
  fScore.set(startNodeId, heuristic(startNode.position, endNode.position));

  while (openSet.size > 0) {
    let current = '';
    let lowestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = id;
      }
    }

    if (current === endNodeId) {
      const waypoints = reconstructPath(cameFrom, current, nodes);
      const distance = gScore.get(current) ?? 0;
      const estimatedTime = Math.round((distance / 1.4) * 1.5);
      const instructions = generateInstructions(waypoints);
      return { distance: Math.round(distance * 10) / 10, estimatedTime, waypoints, instructions };
    }

    openSet.delete(current);
    const neighbors = adj.get(current) || [];

    for (const neighbor of neighbors) {
      const tentativeG = (gScore.get(current) ?? Infinity) + neighbor.distance;
      if (tentativeG < (gScore.get(neighbor.node) ?? Infinity)) {
        cameFrom.set(neighbor.node, current);
        gScore.set(neighbor.node, tentativeG);
        const neighborNode = nodes.get(neighbor.node);
        if (neighborNode) {
          fScore.set(
            neighbor.node,
            tentativeG + heuristic(neighborNode.position, endNode.position)
          );
        }
        openSet.add(neighbor.node);
      }
    }
  }

  return null;
}

function generateInstructions(waypoints: RouteWaypoint[]): string[] {
  if (waypoints.length < 2) return [];
  const instructions: string[] = [];
  instructions.push(`Start at ${waypoints[0].label}`);

  for (let i = 1; i < waypoints.length; i++) {
    const prev = waypoints[i - 1].position;
    const curr = waypoints[i].position;
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const distance = Math.round(Math.sqrt(dx * dx + dy * dy));

    if (i === waypoints.length - 1) {
      instructions.push(`Arrive at ${waypoints[i].label}`);
    } else {
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      let direction: string;
      if (angle >= -45 && angle < 45) direction = 'east';
      else if (angle >= 45 && angle < 135) direction = 'south';
      else if (angle >= -135 && angle < -45) direction = 'north';
      else direction = 'west';
      instructions.push(`Head ${direction} toward ${waypoints[i].label} (${distance}m)`);
    }
  }

  return instructions;
}

export function findNearestNode(
  graph: NavigationGraph,
  position: Position,
  floor: number
): GraphNode | null {
  let nearest: GraphNode | null = null;
  let minDist = Infinity;
  for (const node of graph.nodes) {
    if (node.floor !== floor) continue;
    const dist = heuristic(node.position, position);
    if (dist < minDist) {
      minDist = dist;
      nearest = node;
    }
  }
  return nearest;
}
