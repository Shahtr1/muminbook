import colors from '@/ui/theme/colors';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ReactFlow,
  type Edge,
  type Node,
  Background,
  Controls,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/style.css';
import { Box } from '@chakra-ui/react';
import { ProphetNode } from '@/features/family-tree/nodes/ProphetNode';
import { TextNode } from '@/features/family-tree/nodes/TextNode';
import { CaliphNode } from '@/features/family-tree/nodes/CaliphNode';
import useFamilyTree from '@/features/family-tree/useFamilyTree';
import { createFamilyTree } from '@/features/family-tree/createFamilyTree';
import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { BannerNode } from '@/features/family-tree/nodes/BannerNode';
import { FlagNode } from '@/features/family-tree/nodes/FlagNode';

const nodeTypes = {
  prophet: ProphetNode,
  text: TextNode,
  caliph: CaliphNode,
  banner: BannerNode,
  flag: FlagNode,
};

const handlePositions = (parent, node) => {
  let sourceHandle;
  let targetHandle;
  if (parent.position.x < node.position.x) {
    sourceHandle = 'right';
    targetHandle = 'left';
  }
  if (parent.position.x > node.position.x) {
    sourceHandle = 'left';
    targetHandle = 'right';
  }
  if (parent.position.y < node.position.y) {
    sourceHandle = 'bottom';
    targetHandle = 'top';
  }
  if (parent.position.y > node.position.y) {
    sourceHandle = 'top';
    targetHandle = 'bottom';
  }
  return { sourceHandle, targetHandle };
};

const fitViewOptions = { padding: '4.55%' } as const;
const minimumZoom = 0.1;
const maximumZoom = 2;
const gridGap = 20;
const gridDotSize = 1;
// Keep the dots anchored to the graph coordinates after the grid API change.
const gridOffset = (gridDotSize - gridGap) / 2;

const createEdges = (nodes, color) => {
  return nodes
    .filter((node) => node.parents && node.parents.length > 0)
    .flatMap((node) =>
      node.parents.map((parentId, index) => {
        const parent = nodes.find((n) => n.id === parentId);
        const { sourceHandle, targetHandle } = handlePositions(parent, node);

        const lineages = node.data?.lineages;

        return {
          id: `e${parentId}-${node.id}`,
          source: parentId,
          sourceHandle,
          target: node.id,
          targetHandle,
          type: 'smoothstep',
          style: {
            strokeDasharray: lineages[index] === 'indirect' ? '5 5' : 'none',
            stroke: color,
            strokeWidth: '1.5px',
          },
        };
      })
    )
    .filter(Boolean);
};

export const FamilyTree = () => {
  return (
    <ReactFlowProvider>
      <FamilyTreeContent />
    </ReactFlowProvider>
  );
};

const FamilyTreeContent = () => {
  const { familyTree, isPending, isError } = useFamilyTree();
  const [nodes, setNodes] = useState<
    Node<ReturnType<typeof createFamilyTree>[number]['data']>[]
  >([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const { getNodes, getNodesBounds, setCenter, setViewport } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const canvasRef = useRef<HTMLDivElement>(null);
  const initialViewportSet = useRef(false);
  const memoizedNodeTypes = useMemo(() => nodeTypes, []);

  useEffect(() => {
    if (familyTree && familyTree.length > 0) {
      const formattedNodes = createFamilyTree(familyTree);
      const newEdges = createEdges(formattedNodes, `${colors.node}`);
      setNodes(formattedNodes);
      setEdges(newEdges);
    }
  }, [familyTree]);

  useEffect(() => {
    if (!nodesInitialized || initialViewportSet.current || !canvasRef.current) {
      return;
    }

    const { clientWidth: width, clientHeight: height } = canvasRef.current;
    const bounds = getNodesBounds(getNodes());
    if (!width || !height || !bounds.width || !bounds.height) return;

    // Preserve the original fit-to-view padding, which was relative to the node bounds.
    const zoom = Math.max(
      minimumZoom,
      Math.min(
        maximumZoom,
        width / (bounds.width * 1.1),
        height / (bounds.height * 1.1)
      )
    );
    initialViewportSet.current = true;
    void setViewport({
      x: width / 2 - (bounds.x + bounds.width / 2) * zoom,
      y: height / 2 - (bounds.y + bounds.height / 2) * zoom,
      zoom,
    });
  }, [nodesInitialized, getNodes, getNodesBounds, setViewport]);

  const goto = (member) =>
    setCenter(member?.position.x + 100, member?.position.y + 100, {
      zoom: 1.2,
      duration: 1000,
    });

  const zoomedRef = useRef(false);

  const zoomToLastProphet = () => {
    if (zoomedRef.current) return;

    const lastProphet = nodes.find((node) => node.data.uuid === 'muhammad');
    if (lastProphet) {
      setTimeout(() => {
        goto(lastProphet);
        zoomedRef.current = true;
      }, 500);
    }
  };

  useEffect(() => {
    if (nodes.length > 0) {
      zoomToLastProphet();
    }
  }, [nodes, setCenter]);

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => changes.applyTo(nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => changes.applyTo(eds)),
    []
  );

  if (isPending) return <Loader />;

  if (isError) return <SomethingWentWrong />;

  return (
    <Box
      ref={canvasRef}
      width="100%"
      height="100%"
      css={{
        '& .react-flow__controls': {
          margin: '15px',
        },
        '& .react-flow__controls-button': {
          boxSizing: 'content-box',
          width: '16px',
          height: '16px',
          padding: '5px',
          bg: '#fefefe',
          color: 'black',
          borderBottom: '1px solid #eee',
          _hover: { bg: '#f4f4f4' },
        },
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={memoizedNodeTypes}
        proOptions={{ hideAttribution: true }}
        minZoom={minimumZoom}
        maxZoom={maximumZoom}
        forceColorMode="light"
      >
        <Controls fitViewOptions={fitViewOptions} />
        <Background gap={gridGap} size={gridDotSize} offset={gridOffset} />
      </ReactFlow>
    </Box>
  );
};
