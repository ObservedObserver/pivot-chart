import { useCallback, useMemo, useRef, useState } from 'react';
import { Aggregators, AsyncPivotChart, DragableFields, Theme, ToolBar } from '../src/index.js';
import type { AggNodeConfig, DraggableFieldState, Field, Measure, VisType } from '../src/index.js';
import type { AsyncCacheCube, QueryPath } from '../src/utils.js';
import { getTitanicData } from './mock.js';
import { TitanicCubeService } from './service.js';

const { dimensions, measures: measureFields } = getTitanicData();
const fields: Field[] = [...dimensions, ...measureFields].map(id => ({ id, name: id }));
const initDraggableState: DraggableFieldState = {
  fields: [],
  rows: [],
  columns: [],
  measures: [],
};

Theme.registerTheme({
  root: {
    display: true,
    label: 'root',
  },
  summary: {
    label: '(total)',
  },
});

function AsyncApp() {
  const [fieldState, setFieldState] = useState(initDraggableState);
  const [visType, setVisType] = useState<VisType>('number');
  const [aggNodeConfig, setAggNodeConfig] = useState<AggNodeConfig>({ row: false, column: false });
  const cubeRef = useRef<AsyncCacheCube>(undefined);

  const measures = useMemo<Measure[]>(() => fieldState.measures.map(field => ({
    ...field,
    aggregator: Aggregators[(field.aggName || 'sum') as keyof typeof Aggregators],
    minWidth: 100,
    formatter: field.id === 'Survived' ? value => `${value} *` : undefined,
  })), [fieldState.measures]);
  const cubeQuery = useCallback((path: QueryPath, measureIds: string[]) => {
    const ops = measureIds.map(id => measures.find(measure => measure.id === id)?.aggName || 'sum');
    return TitanicCubeService(path.map(node => node.dimCode), measureIds, ops);
  }, [measures]);

  return (
    <div>
      <DragableFields onStateChange={setFieldState} fields={fields} />
      <ToolBar
        visType={visType}
        onVisTypeChange={setVisType}
        showAggregatedNode={aggNodeConfig}
        onShowAggNodeChange={setAggNodeConfig}
      />
      <AsyncPivotChart
        cubeRef={cubeRef}
        visType={visType}
        rows={fieldState.rows}
        columns={fieldState.columns}
        defaultExpandedDepth={{ rowDepth: 20, columnDepth: 20 }}
        showAggregatedNode={aggNodeConfig}
        cubeQuery={cubeQuery}
        measures={measures}
      />
    </div>
  );
}

export default AsyncApp;
