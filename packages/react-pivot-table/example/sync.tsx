import { useMemo, useState } from 'react';
import { Aggregators, DragableFields, PivotChart, ToolBar } from '../src/index.js';
import type { AggNodeConfig, DraggableFieldState, Field, VisType } from '../src/index.js';
import { getTitanicData } from './mock.js';

const { dataSource, dimensions, measures: measureFields } = getTitanicData();
const fields: Field[] = [...dimensions, ...measureFields].map(id => ({ id, name: id }));
const initDraggableState: DraggableFieldState = {
  fields: [],
  rows: [],
  columns: [],
  measures: [],
};

function SyncApp() {
  const [fieldState, setFieldState] = useState(initDraggableState);
  const [visType, setVisType] = useState<VisType>('number');
  const [aggNodeConfig, setAggNodeConfig] = useState<AggNodeConfig>({ row: false, column: false });

  const measures = useMemo(() => fieldState.measures.map(field => ({
    ...field,
    aggregator: Aggregators[(field.aggName || 'sum') as keyof typeof Aggregators],
  })), [fieldState.measures]);

  return (
    <div>
      <DragableFields onStateChange={setFieldState} fields={fields} />
      <ToolBar
        visType={visType}
        onVisTypeChange={setVisType}
        showAggregatedNode={aggNodeConfig}
        onShowAggNodeChange={setAggNodeConfig}
      />
      <PivotChart
        defaultExpandedDepth={{ rowDepth: 20, columnDepth: 20 }}
        showAggregatedNode={aggNodeConfig}
        visType={visType}
        dataSource={dataSource}
        rows={fieldState.rows}
        columns={fieldState.columns}
        measures={measures}
      />
    </div>
  );
}

export default SyncApp;
