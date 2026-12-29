import { Tooltip } from '@muminbook/web/ui/tooltip';
import colors from '@muminbook/web/ui/theme/colors';
import {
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
  ControlButton,
  Panel,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
  useViewportStore,
} from '@xyflow/react';
import '@xyflow/react/style.css';
import { Box, Flex, Grid, GridItem, Text } from '@chakra-ui/react';
import { LuLock, LuLockOpen } from 'react-icons/lu';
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
import { familyTreeArabicTypography } from './FamilyTreeArabicName';
import { FamilyTreeReferences } from './FamilyTreeReferences';
import {
  ReferenceButton,
  referenceTitles,
  type ReferenceView,
} from './FamilyTreeReferenceDialog';
import {
  LuCompass,
  LuList,
  LuUsersRound,
  PiTreeStructure,
} from './icons/ReferenceIcons';
import { FitViewIcon, ZoomInIcon, ZoomOutIcon } from './icons/ViewportIcons';
import type { FamilyTreeHandle } from './types';

type FamilyTreeNode = Node<ReturnType<typeof createFamilyTree>[number]['data']>;

const nodeTypes = {
  prophet: ProphetNode,
  text: TextNode,
  caliph: CaliphNode,
  banner: BannerNode,
  flag: FlagNode,
};

function edgeHandles(
  parent: FamilyTreeNode,
  node: FamilyTreeNode
): [FamilyTreeHandle['id'], FamilyTreeHandle['id']] {
  if (parent.position.y < node.position.y) return ['bottom', 'top'];
  if (parent.position.y > node.position.y) return ['top', 'bottom'];
  if (parent.position.x < node.position.x) return ['right', 'left'];
  if (parent.position.x > node.position.x) return ['left', 'right'];
  return ['top', 'top'];
}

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

function FamilyTreeControls({
  locked,
  onToggleLock,
}: {
  locked: boolean;
  onToggleLock: () => void;
}) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const atMaximumZoom = useViewportStore(
    ({ transform }) => transform[2] >= maximumZoom
  );
  const atMinimumZoom = useViewportStore(
    ({ transform }) => transform[2] <= minimumZoom
  );
  const lockLabel = locked ? 'Unlock node dragging' : 'Lock node dragging';
  return (
    <Controls showZoom={false} showFitView={false} showInteractive={false}>
      <Tooltip content="Zoom In">
        <ControlButton
          className="react-flow__controls-zoomin"
          aria-label="Zoom In"
          disabled={atMaximumZoom}
          onClick={() => void zoomIn()}
        >
          <ZoomInIcon />
        </ControlButton>
      </Tooltip>
      <Tooltip content="Zoom Out">
        <ControlButton
          className="react-flow__controls-zoomout"
          aria-label="Zoom Out"
          disabled={atMinimumZoom}
          onClick={() => void zoomOut()}
        >
          <ZoomOutIcon />
        </ControlButton>
      </Tooltip>
      <Tooltip content="Fit View">
        <ControlButton
          className="react-flow__controls-fitview"
          aria-label="Fit View"
          onClick={() => void fitView(fitViewOptions)}
        >
          <FitViewIcon />
        </ControlButton>
      </Tooltip>
      <Tooltip content={lockLabel}>
        <ControlButton aria-label={lockLabel} onClick={onToggleLock}>
          {locked ? (
            <LuLock aria-hidden="true" />
          ) : (
            <LuLockOpen aria-hidden="true" />
          )}
        </ControlButton>
      </Tooltip>
    </Controls>
  );
}

function addHandle(
  node: FamilyTreeNode,
  id: FamilyTreeHandle['id'],
  type: FamilyTreeHandle['type']
) {
  const handles = node.data.handles;
  if (!handles.some((handle) => handle.id === id && handle.type === type))
    handles.push({ id, type });
}

function createEdges(nodes: ReturnType<typeof createFamilyTree>): Edge[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const edges: Edge[] = [];
  for (const node of nodes) {
    node.parents?.forEach((parentId, index) => {
      const parent = byId.get(parentId);
      if (!parent) return;
      const [sourceHandle, targetHandle] = edgeHandles(parent, node);
      addHandle(parent, sourceHandle, 'source');
      addHandle(node, targetHandle, 'target');
      edges.push({
        id: `e${parentId}-${node.id}`,
        source: parentId,
        sourceHandle,
        target: node.id,
        targetHandle,
        type: 'smoothstep',
        style: {
          strokeDasharray:
            node.data.lineages[index] === 'indirect' ? '5 5' : 'none',
          stroke: colors.node,
          strokeWidth: '1.5px',
        },
      });
    });
  }
  return edges;
}

export const FamilyTree = () => {
  return (
    <ReactFlowProvider>
      <FamilyTreeContent />
    </ReactFlowProvider>
  );
};

const FamilyTreeContent = () => {
  const { familyTree, isPending, isFetching, isPaused, isError, refetch } =
    useFamilyTree();
  const { colorMode } = useColorMode();
  const { border, icon, state, surface, brand, text } = useSemanticColors();
  const [nodes, setNodes] = useState<FamilyTreeNode[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [opening, setOpening] = useState(false);
  const [locked, setLocked] = useState(false);
  const [reference, setReference] = useState<{
    view: ReferenceView;
    prophet?: string;
  }>();
  const [referenceOpen, setReferenceOpen] = useState(false);
  const referenceTrigger = useRef<HTMLElement>(null);
  const openReference = useCallback(
    (view: ReferenceView, trigger: HTMLElement, prophet?: string) => {
      referenceTrigger.current = trigger;
      setReference({ view, prophet });
      setReferenceOpen(true);
    },
    []
  );
  const openProphet = useCallback(
    (id: string, trigger: HTMLElement) => {
      openReference('prophets', trigger, id);
    },
    [openReference]
  );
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
    if (!familyTree.length) initialViewportSet.current = false;
    const formattedNodes = createFamilyTree(familyTree, openProphet);
    const newEdges = createEdges(formattedNodes);
    setNodes(formattedNodes);
    setEdges(newEdges);
  }, [familyTree, openProphet]);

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
          duration: 220,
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
        : 180,
    });
  }

  if (!familyTree.length) {
    if (!isPaused && (isPending || isFetching))
      return <Loader role="status" aria-label="Loading Family Tree" />;
    if (isError || isPaused)
      return (
        <SomethingWentWrong retryTarget="page" onRetry={() => void refetch()} />
      );
    return (
      <Flex w="full" h="full" align="center" justify="center" p="4">
        <Text role="status" color={text.secondary} textAlign="center">
          No family tree members to display.
        </Text>
      </Flex>
    );
  }

  return (
    <Box
      ref={canvasRef}
      width="100%"
      height="100%"
      css={{
        '--family-tree-credit-height': `${creditHeight}px`,
        '--family-tree-control-inset': '15px',
        '& .react-flow': {
          '--xy-background-color': 'transparent',
        },
        '& .react-flow__renderer, & .react-flow__background': {
          h: 'calc(100% - var(--family-tree-credit-height)) !important',
        },
        '& .react-flow__renderer': { overflow: 'hidden' },
        '& .family-tree-node-label': {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          w: '100%',
          fontSize: '5px',
          color: colorMode === 'dark' ? 'whiteAlpha.900' : 'node',
          '&[data-on-card]': {
            minW: 0,
            px: '4px',
            py: '3px',
            gap: '1px',
            fontSize: '6px',
            color: 'white',
            overflowWrap: 'anywhere',
            '& > p': { maxW: '100%' },
            '& > :not([lang="ar"])': {
              letterSpacing: '0.015em',
              lineHeight: '1.25',
            },
          },
          '& .family-tree-islamic-name': {
            fontSize: '1.4em',
            fontWeight: 'bold',
          },
          '& [lang="ar"]': {
            ...familyTreeArabicTypography,
            fontSize: '13px',
          },
        },
        '& .react-flow__panel.family-tree-reference-top': {
          w: 'calc(100% - 2 * var(--family-tree-control-inset))',
          transform: 'translateX(-50%)',
          mx: '0',
          mt: 'var(--family-tree-control-inset)',
          pointerEvents: 'none',
          '& [data-reference-control]': { pointerEvents: 'auto' },
        },
        '& .react-flow__panel.family-tree-reference-bottom': {
          mx: 'var(--family-tree-control-inset)',
          mb: 'calc(var(--family-tree-credit-height) + 12px)',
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
          margin: 'var(--family-tree-control-inset)',
          mb: 'calc(var(--family-tree-credit-height) + 62px)',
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
        nodesDraggable={!locked}
        elementsSelectable={!locked}
        onlyRenderVisibleElements={opening}
        minZoom={minimumZoom}
        maxZoom={maximumZoom}
        forceColorMode={colorMode}
      >
        {nodesInitialized && !!familyTree?.length && (
          <Panel
            position="top-center"
            className="family-tree-reference-top nodrag nopan nowheel"
          >
            <Grid
              alignItems="center"
              templateColumns={{
                base: '5.5rem minmax(0, 1fr) 5.5rem',
                md: 'minmax(0, 1fr) minmax(0, 20rem) minmax(0, 1fr)',
              }}
              templateAreas='"surahs search prophets"'
              css={{
                '& [data-tree-index] > button': {
                  px: { mdDown: '2' },
                  gap: { mdDown: '1.5' },
                  fontSize: { mdDown: 'xs' },
                },
                '&:has([data-tree-search]:focus-within)': {
                  gridTemplateAreas: { mdDown: '"search search search"' },
                  '& [data-tree-index]': { display: { mdDown: 'none' } },
                  '& [data-tree-search]': { maxW: { mdDown: 'none' } },
                },
              }}
              gap={{ base: 2, md: 4 }}
            >
              <GridItem
                gridArea="surahs"
                justifySelf="start"
                data-reference-control
                data-tree-index
              >
                <ReferenceButton
                  title={referenceTitles.surahs}
                  icon={LuList}
                  onClick={(trigger) => openReference('surahs', trigger)}
                />
              </GridItem>
              <GridItem
                gridArea="search"
                justifySelf="center"
                w="full"
                maxW="20rem"
                data-reference-control
                data-tree-search
              >
                <FamilyTreeSearch
                  members={familyTree}
                  onSelect={(member) => centerOnMember(member._id)}
                />
              </GridItem>
              <GridItem
                gridArea="prophets"
                justifySelf="end"
                data-reference-control
                data-tree-index
              >
                <ReferenceButton
                  title={referenceTitles.prophets}
                  icon={PiTreeStructure}
                  onClick={(trigger) => openReference('prophets', trigger)}
                />
              </GridItem>
            </Grid>
          </Panel>
        )}
        <Panel
          position="bottom-left"
          className="family-tree-reference-bottom nodrag nopan"
        >
          <ReferenceButton
            title={referenceTitles.legend}
            icon={LuCompass}
            onClick={(trigger) => openReference('legend', trigger)}
          />
        </Panel>
        <Panel
          position="bottom-right"
          className="family-tree-reference-bottom nodrag nopan"
        >
          <ReferenceButton
            title={referenceTitles.names}
            icon={LuUsersRound}
            onClick={(trigger) => openReference('names', trigger)}
          />
        </Panel>
        <FamilyTreeControls
          locked={locked}
          onToggleLock={() => setLocked((value) => !value)}
        />
        <Background gap={gridGap} size={gridDotSize} offset={gridOffset} />
      </ReactFlow>
      {reference && (
        <FamilyTreeReferences
          key={reference.view + (reference.prophet ?? '')}
          view={reference.view}
          isOpen={referenceOpen}
          prophet={reference.prophet}
          members={familyTree}
          finalFocusEl={() => referenceTrigger.current}
          onClose={() => setReferenceOpen(false)}
          onShowOnTree={(id) => {
            setReferenceOpen(false);
            centerOnMember(id);
          }}
        />
      )}
    </Box>
  );
};
