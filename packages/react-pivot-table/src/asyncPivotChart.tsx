import { useMemo, useState, useEffect, useEffectEvent } from 'react';
import { DimensionArea, type DataSource, type NestTree, type Record, type Filter, type PivotBaseProps, type Field } from './common.js';
import LeftNestGrid from './leftNestGrid.js';
import TopNestGrid from './topNestGrid.js';
import CrossTable from './crossTable.js';
import { useNestFields, AsyncCacheCube, type QueryPath, type cmpFunc } from './utils.js';
import { StyledTable } from './components/styledTable.js';
import { getTheme } from './theme.js';

const theme = getTheme();
const emptyNestTree: NestTree = { id: theme.root.label };
const emptyFields: Field[] = [];

interface AsyncPivotChartProps extends PivotBaseProps {
  cubeQuery: (path: QueryPath, measures: string[]) => Promise<DataSource>;
  branchFilters?: Filter[];
  dimensionCompare?: cmpFunc;
  onNestTreeChange?: (leftTree: NestTree, topTree: NestTree) => void;
  cubeRef?: { current: AsyncCacheCube | undefined };
  highlightPathList?: any[][];
}

interface ExpandedGrid {
  sourceTree: NestTree;
  expandedTree: NestTree;
  paths: string[][];
}

const AsyncPivotChart = (props: AsyncPivotChartProps) => {
  const {
    rows = emptyFields,
    columns = emptyFields,
    measures = emptyFields,
    visType = 'number',
    defaultExpandedDepth = {
      rowDepth: 0,
      columnDepth: 1
    },
    cubeQuery,
    branchFilters,
    dimensionCompare,
    showAggregatedNode = {
      [DimensionArea.row]: true,
      [DimensionArea.column]: true
    },
    onNestTreeChange,
    cubeRef,
    highlightPathList
  } = props;
  const {
    rowDepth: defaultRowDepth = 1,
    columnDepth: defaultColumnDepth = 1
  } = defaultExpandedDepth;
  const [emptyGridHeight, setEmptyGridHeight] = useState(0);
  const [expandedRows, setExpandedRows] = useState<ExpandedGrid>();
  const [expandedColumns, setExpandedColumns] = useState<ExpandedGrid>();
  const [crossMatrix, setCrossMatrix] = useState<(Record | Record[])[][]>([]);
  const {
    nestRows,
    nestColumns,
    dimensionsInView,
    facetMeasures,
    viewMeasures
  } = useNestFields(visType, rows, columns, measures);

  const asyncCube = useMemo(() => new AsyncCacheCube({
    asyncCubeQuery: cubeQuery,
    cmp: dimensionCompare
  }), [cubeQuery, dimensionCompare]);
  const treeRequest = useMemo(() => ({ asyncCube, nestRows, nestColumns, branchFilters }),
    [asyncCube, nestRows, nestColumns, branchFilters]);
  const [resolvedTrees, setResolvedTrees] = useState<{
    request: typeof treeRequest;
    left: NestTree;
    top: NestTree;
  }>();
  const trees = resolvedTrees?.request === treeRequest ? resolvedTrees : undefined;
  const leftNestTree = trees?.left ?? emptyNestTree;
  const topNestTree = trees?.top ?? emptyNestTree;
  const notifyNestTreeChange = useEffectEvent((left: NestTree, top: NestTree) => {
    onNestTreeChange?.(left, top);
  });

  useEffect(() => {
    if (!cubeRef) return;
    cubeRef.current = asyncCube;
    return () => {
      if (cubeRef.current === asyncCube) cubeRef.current = undefined;
    };
  }, [asyncCube, cubeRef]);

  useEffect(() => {
    let ignore = false;
    const { asyncCube, nestRows, nestColumns, branchFilters } = treeRequest;
    Promise.all([
      asyncCube.getCuboidNestTree(nestRows, branchFilters),
      asyncCube.getCuboidNestTree(nestColumns, branchFilters)
    ]).then(([left, top]) => {
      if (!ignore) setResolvedTrees({ request: treeRequest, left, top });
    }, error => {
      if (!ignore) console.error('Failed to load pivot headers', error);
    });
    return () => { ignore = true; };
  }, [treeRequest]);

  useEffect(() => {
    if (!trees || expandedRows?.sourceTree !== trees.left || expandedColumns?.sourceTree !== trees.top) return;

    let ignore = false;
    asyncCube.requestCossMatrix(visType, expandedRows.paths, expandedColumns.paths, rows, columns, measures, dimensionsInView).then(matrix => {
      if (ignore) return;
      setCrossMatrix(matrix);
      notifyNestTreeChange(expandedRows.expandedTree, expandedColumns.expandedTree);
    }, error => {
      if (!ignore) console.error('Failed to load pivot cells', error);
    });
    return () => { ignore = true; };
  }, [asyncCube, trees, expandedRows, expandedColumns, rows, columns, measures, dimensionsInView, visType]);
  return (
    <div
      style={{ border: `1px solid ${theme.table.borderColor}`, overflow: 'auto' }}
    >
      <div style={{ display: "flex", flexWrap: "nowrap" }}>
        <div>
          <div
            style={{ height: emptyGridHeight, backgroundColor: theme.table.thead.backgroundColor }}
          ></div>
          <LeftNestGrid
            defaultExpandedDepth={defaultRowDepth}
            visType={visType}
            depth={nestRows.length}
            data={leftNestTree}
            onExpandChange={(paths, expandedTree) => {
              setExpandedRows({ sourceTree: leftNestTree, paths, expandedTree });
            }}
            showAggregatedNode={showAggregatedNode.row}
            highlightPathList={highlightPathList}
          />
        </div>
        <StyledTable>
          <TopNestGrid
            defaultExpandedDepth={defaultColumnDepth}
            depth={nestColumns.length}
            measures={measures}
            data={topNestTree}
            onSizeChange={(w, h) => {
              setEmptyGridHeight(h);
            }}
            onExpandChange={(paths, expandedTree) => {
              setExpandedColumns({ sourceTree: topNestTree, paths, expandedTree });
            }}
            showAggregatedNode={showAggregatedNode.column}
            highlightPathList={highlightPathList}
          />
          <CrossTable
            visType={visType}
            matrix={crossMatrix}
            measures={facetMeasures}
            dimensionsInView={dimensionsInView}
            measuresInView={viewMeasures}
          />
        </StyledTable>
      </div>
    </div>
  );
}

export default AsyncPivotChart;
