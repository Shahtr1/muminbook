import colors from '@/ui/theme/colors';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import ReactFlow, {
  type Edge,
  type Node,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  ReactFlowProvider,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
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
  const { fitView, setCenter } = useReactFlow();
  const memoizedNodeTypes = useMemo(() => nodeTypes, []);

  useEffect(() => {
    if (familyTree && familyTree.length > 0) {
      const formattedNodes = createFamilyTree(familyTree);
      const newEdges = createEdges(formattedNodes, `${colors.node}`);
      setNodes(formattedNodes);
      setEdges(newEdges);
    }
  }, [familyTree]);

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
  }, [nodes, fitView, setCenter]);

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  if (isPending) return <Loader />;

  if (isError) return <SomethingWentWrong />;

  return (
    <Box
      width="100%"
      height="100%"
      css={{
        '& .react-flow__controls-button': {
          bg: '#fefefe',
          color: 'black',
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
        fitView
        proOptions={{ hideAttribution: true }}
        minZoom={0.1}
      >
        <Controls />
        <Background />
      </ReactFlow>
    </Box>
  );
};
