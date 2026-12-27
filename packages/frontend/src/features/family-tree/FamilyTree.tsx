import colors from '@muminbook/web/ui/theme/colors';
import React, {
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  ReactFlow,
  type Edge,
  type Node,
  Background,
  Controls,
  Panel,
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
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { BannerNode } from '@/features/family-tree/nodes/BannerNode';
import { FlagNode } from '@/features/family-tree/nodes/FlagNode';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { FamilyTreeSearch } from './FamilyTreeSearch';

type FamilyTreeNode = Node<ReturnType<typeof createFamilyTree>[number]['data']>;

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
const openingZoom = 0.82;
const prophetZoom = 1.2;
const searchZoom = 1.6;
const gridGap = 20;
const gridDotSize = 1;
const creditHeight = 20;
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
  const { colorMode } = useColorMode();
  const { border, icon, state, surface, brand, text } = useSemanticColors();
  const [nodes, setNodes] = useState<FamilyTreeNode[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [opening, setOpening] = useState(false);
  const {
    getNode,
    getNodes,
    getNodesBounds,
    getZoom,
    setCenter,
    setViewport,
    viewportInitialized,
  } = useReactFlow<FamilyTreeNode>();
  const nodesInitialized = useNodesInitialized();
  const canvasRef = useRef<HTMLDivElement>(null);
  const initialViewportSet = useRef(false);

  useEffect(() => {
    if (familyTree && familyTree.length > 0) {
      const formattedNodes = createFamilyTree(familyTree);
      const newEdges = createEdges(formattedNodes, `${colors.node}`);
      setNodes(formattedNodes);
      setEdges(newEdges);
    }
  }, [familyTree]);

  useLayoutEffect(() => {
    if (
      !viewportInitialized ||
      !nodesInitialized ||
      initialViewportSet.current ||
      !canvasRef.current
    ) {
      return;
    }

    const { clientWidth: width, clientHeight } = canvasRef.current;
    const height = clientHeight - creditHeight;
    const measuredNodes = getNodes();
    const bounds = getNodesBounds(measuredNodes);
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
    const centeredViewport = (
      rect: ReturnType<typeof getNodesBounds>,
      zoom: number
    ) => ({
      x: width / 2 - (rect.x + rect.width / 2) * zoom,
      y: height / 2 - (rect.y + rect.height / 2) * zoom,
      zoom,
    });

    initialViewportSet.current = true;
    const prophet = measuredNodes.find((node) => node.data.uuid === 'muhammad');
    if (!prophet) {
      void setViewport(centeredViewport(bounds, zoom));
      return;
    }

    const prophetBounds = getNodesBounds([prophet]);
    const focus = centeredViewport(prophetBounds, prophetZoom);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void setViewport(focus);
      return;
    }

    // Start in the same part of the tree to avoid panning across the full graph.
    setOpening(true);
    void setViewport(centeredViewport(prophetBounds, openingZoom)).then(() => {
      window.requestAnimationFrame(() => {
        void setViewport(focus, {
          duration: 360,
          interpolate: 'linear',
          ease: (progress) => 1 - (1 - progress) ** 2,
        }).finally(() => startTransition(() => setOpening(false)));
      });
    });
  }, [
    viewportInitialized,
    nodesInitialized,
    getNodes,
    getNodesBounds,
    setViewport,
  ]);

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => changes.applyTo(nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => changes.applyTo(eds)),
    []
  );

  function centerOnMember(id: string) {
    const node = getNode(id);
    if (!node) return;
    const { x, y, width, height } = getNodesBounds([node]);
    void setCenter(x + width / 2, y + height / 2, {
      zoom: Math.max(searchZoom, getZoom()),
      duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 0
        : 320,
    });
  }

  if (isPending) return <Loader />;

  if (isError) return <SomethingWentWrong />;

  return (
    <Box
      ref={canvasRef}
      width="100%"
      height="100%"
      css={{
        '--family-tree-credit-height': `${creditHeight}px`,
        '& .react-flow': {
          '--xy-background-color': 'transparent',
        },
        '& .react-flow__renderer, & .react-flow__background': {
          h: 'calc(100% - var(--family-tree-credit-height)) !important',
        },
        '& .react-flow__renderer': { overflow: 'hidden' },
        '& .family-tree-search-panel': {
          w: 'min(20rem, calc(100% - 30px))',
          left: { base: 0, md: 'auto' },
          mt: '15px',
          mx: { base: 'auto', md: '15px' },
        },
        '& .react-flow__attribution.bottom': {
          h: 'var(--family-tree-credit-height)',
          display: 'flex',
          alignItems: 'center',
          px: '2',
          py: '0',
          bg: 'transparent',
          '& a': { color: text.secondary, lineHeight: '12px' },
        },
        '& .react-flow__controls': {
          margin: '15px',
          borderWidth: '1px',
          borderColor: border.subtle,
          borderRadius: 'md',
          boxShadow: 'sm',
          overflow: 'hidden',
        },
        '& .react-flow__controls-button': {
          boxSize: { base: 10, md: 8 },
          bg: surface.elevated,
          color: icon.default,
          borderBottom: '1px solid',
          borderBottomColor: border.subtle,
          _last: { borderBottom: '0' },
          _hover: { bg: state.hoverSurface },
          _focusVisible: {
            outline: '2px solid',
            outlineColor: brand.primary,
            outlineOffset: '-2px',
          },
        },
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        nodesConnectable={false}
        onlyRenderVisibleElements={opening}
        minZoom={minimumZoom}
        maxZoom={maximumZoom}
        forceColorMode={colorMode}
      >
        {nodesInitialized && !!familyTree?.length && (
          <Panel
            position="top-right"
            className="family-tree-search-panel nodrag nopan nowheel"
          >
            <FamilyTreeSearch
              members={familyTree}
              onSelect={(member) => centerOnMember(member._id)}
            />
          </Panel>
        )}
        <Controls fitViewOptions={fitViewOptions} />
        <Background gap={gridGap} size={gridDotSize} offset={gridOffset} />
      </ReactFlow>
    </Box>
  );
};
