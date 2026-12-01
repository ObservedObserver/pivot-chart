import { useMemo, useState } from 'react';
import { DimensionArea, type DataSource, type NestTree, type Field, type PivotBaseProps } from './common.js';
import { createCube, sum } from 'cube-core';
import type { momentCube } from 'cube-core/built/core/index.js';
import LeftNestGrid from './leftNestGrid.js';
import TopNestGrid from './topNestGrid.js';
import CrossTable from './crossTable.js';
import { getPureNestTree, getCossMatrix, getNestFields } from './utils.js';
import { StyledTable } from './components/styledTable.js';
import { getTheme } from './theme.js';

const theme = getTheme();
const emptyFields: Field[] = [];
const emptyDataSource: DataSource = [];

interface PivotChartProps extends PivotBaseProps {
  dataSource: DataSource
}
function useMetaTransform(rowList: Field[], columnList: Field[], measureList: Field[]) {
  const rows = useMemo<string[]>(() => rowList.map(f => f.id), [rowList])
  const columns = useMemo<string[]>(() => columnList.map(f => f.id), [columnList])
  const measures = useMemo<string[]>(() => measureList.map(f => f.id), [measureList])
  return { rows, columns, measures }
}
const PivotChart = (props: PivotChartProps) => {
  const {
    rows: rowList = emptyFields,
    columns: columnList = emptyFields,
    measures: measureList = emptyFields,
    dataSource = emptyDataSource,
    visType = 'number',
    defaultExpandedDepth = {
      rowDepth: 0,
      columnDepth: 1
    },
    showAggregatedNode = {
      [DimensionArea.row]: true,
      [DimensionArea.column]: true
    }
  } = props;
  const {
    rowDepth: defaultRowDepth = 1,
    columnDepth: defaultColumnDepth = 1
  } = defaultExpandedDepth;
  const [emptyGridHeight, setEmptyGridHeight] = useState<number>(0);
  const [rowLPList, setRowLPList] = useState<string[][]>([]);
  const [columnLPList, setColumnLPList] = useState<string[][]>([]);
  const { rows, columns, measures } = useMetaTransform(rowList, columnList, measureList);
  const {
    nestRows,
    nestColumns,
    dimensionsInView,
    facetMeasures,
    viewMeasures
  } = useMemo(() => {
    return getNestFields(visType, rowList, columnList, measureList)
  }, [rowList, columnList, measureList, visType]);

  const cube = useMemo(() =>
    createCube({
      type: 'moment',
      factTable: dataSource,
      dimensions: [...rows, ...columns],
      measures,
      aggFunc: sum
    }) as momentCube,
    [dataSource, rows, columns, measures]
  );

  const leftNestTree = useMemo<NestTree>(() => {
    return getPureNestTree(dataSource, nestRows.map(r => r.id));
  }, [dataSource, nestRows]);
  const topNestTree = useMemo<NestTree>(() => {
    return getPureNestTree(dataSource, nestColumns.map(c => c.id));
  }, [dataSource, nestColumns]);

  const crossMatrix = useMemo(() => {
    return getCossMatrix(visType, cube, rowLPList, columnLPList, rows, columns, measureList, dimensionsInView.map(d => d.id));
  }, [cube, rows, columns, measureList, dimensionsInView, rowLPList, columnLPList, visType]);
  return (
    <div
      style={{ border: `1px solid ${theme.table.borderColor}`, overflowX: "auto" }}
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
            onExpandChange={lpList => {
              setRowLPList(lpList);
            }}
            showAggregatedNode={showAggregatedNode.row}
          />
        </div>
        <StyledTable>
          <TopNestGrid
            defaultExpandedDepth={defaultColumnDepth}
            depth={nestColumns.length}
            measures={measureList}
            data={topNestTree}
            onSizeChange={(w, h) => {
              setEmptyGridHeight(h);
            }}
            onExpandChange={lpList => {
              setColumnLPList(lpList);
            }}
            showAggregatedNode={showAggregatedNode.column}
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

export default PivotChart;
