import { Aggregators } from '../src/index.js';
import type { DataSource, Record } from '../src/index.js';
import { getTitanicData } from './mock.js';

function getAggregator(type: string) {
  switch (type) {
    case 'mean':
      return Aggregators.mean;
    case 'count':
      return Aggregators.count;
    default:
      return Aggregators.sum;
  }
}

const { dataSource } = getTitanicData();

function aggregate(data: DataSource, dimensions: string[], measures: string[], ops: string[]): DataSource {
  const groups = new Map<string, DataSource>();

  for (const record of data) {
    const key = dimensions.map(dimension => record[dimension]).join('-');
    const group = groups.get(key);
    if (group) {
      group.push(record);
    } else {
      groups.set(key, [record]);
    }
  }

  return Array.from(groups.values(), group => {
    const row: Record = {};
    for (const dimension of dimensions) {
      row[dimension] = group[0][dimension];
    }
    measures.forEach((measure, index) => {
      row[measure] = getAggregator(ops[index])(group, [measure])[measure];
    });
    return row;
  });
}

export async function TitanicCubeService(
  dimensions: string[],
  measureIds: string[],
  ops: string[],
): Promise<DataSource> {
  return aggregate(dataSource, dimensions, measureIds, ops);
}
