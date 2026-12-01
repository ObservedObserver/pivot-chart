import { useMemo, type ReactNode } from 'react';
import VegaChart from './charts/vegaChart.js';

import type { Record, VisType, Measure, Field } from './common.js';
import { getVisualScale, type VisualScaleSpace } from './lib/scale/inedx.js';
interface CrossTableProps {
  matrix: (Record | Record[])[][];
  measures: Measure[];
  dimensionsInView: Field[];
  measuresInView: Measure[];
  visType: VisType;
}
function getCellContent(visType: VisType, cell: Record | Record[], facetMeasure: Measure, dimensionsInView: Field[], measuresInView: Measure[], visualScale: VisualScaleSpace | null): ReactNode {
  const viewDimCode = dimensionsInView.length > 0 ? dimensionsInView[0].id : 'total';
  switch (visType) {
    case 'bar':
    case 'line':
      return (<div className="vis-container">
        {visualScale && Array.isArray(cell) && <VegaChart
          xScale={visualScale.dimensions.find(dim => dim.id === viewDimCode)}
          yScale={visualScale.measures.find(mea => mea.id === facetMeasure.id)}
          markType={visType}
          dataSource={cell}
          x={viewDimCode}
          y={facetMeasure.id} />}
      </div>)
    case 'scatter':
      return (
        <div className="vis-container">
          {visualScale && Array.isArray(cell) && measuresInView[0] && (
            <VegaChart
              xScale={visualScale.measures.find(mea => mea.id === measuresInView[0].id)}
              yScale={visualScale.measures.find(mea => mea.id === facetMeasure.id)}
              markType={visType}
              dataSource={cell}
              x={measuresInView[0].id}
              y={facetMeasure.id}
            />
          )}
        </div>
      );
    case 'number':
    default:
      if (cell && !Array.isArray(cell)) {
        const value = cell[facetMeasure.id];
        return facetMeasure.formatter ? facetMeasure.formatter(value) : value || '--';
      }
      return '--';
  }
}
const CrossTable = (props: CrossTableProps) => {
  const { matrix, measures, dimensionsInView, measuresInView, visType } = props;
  const visualScale = useMemo<null | VisualScaleSpace>(() => {
    if (visType === 'number') {
      // todo: scale for number case. used for heatmap in future
      return null
    }
    const chartMatrix = matrix.map(row => row.map(cell => Array.isArray(cell) ? cell : []));
    return getVisualScale(chartMatrix, dimensionsInView, measures.concat(measuresInView));
  }, [matrix, dimensionsInView, measures, measuresInView, visType]);
  return (
    <tbody className="vis">
      {matrix.map((row, rIndex) => {
        return (
          <tr key={rIndex}>
            {row.flatMap((cell, cIndex) => {
              return measures.map(mea => (
                <td key={`${rIndex}-${cIndex}-${mea.id}`}>
                  {
                    getCellContent(visType, cell, mea, dimensionsInView, measuresInView, visualScale)
                  }
                </td>
              ));
            })}
          </tr>
        );
      })}
    </tbody>
  );
}

export default CrossTable;
