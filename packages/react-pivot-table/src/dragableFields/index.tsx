import { useState, useEffect, useEffectEvent, type ReactNode } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { styled } from 'styled-components';
import type { Field } from '../common.js';
import Select, { type Option } from './select.js';

const RootContainer = styled.div`
  font-size: 12px;
`;

const FieldsContainer = styled.div`
  display: flex;
  padding: 0.2em;
  overflow: auto;
  min-height: 2.4em;
`;

const FieldListSegment = styled.div`
  display: flex;
  border: 1px solid #DFE3E8;
  margin: 0.2em;
  div.fl-header {
    flex-basis: 100px;
    flex-shrink: 0;
    border-right: 1px solid #DFE3E8;
    background-color: #DFE3E8;
    h4 {
      margin: 0.6em;
      font-weight: 400;
    }
  }
  div.fl-container {
    flex-grow: 10;
    min-width: 0;
  }
`;

const aggregatorList: Option[] = [
  {
    id: 'sum',
    name: 'Sum'
  },
  {
    id: 'mean',
    name: 'Mean'
  },
  {
    id: 'count',
    name: 'Count'
  }
]

const FieldListContainer = ({ name, children }: { name: string; children: ReactNode }) => {
  return <FieldListSegment>
    <div className="fl-header">
      <h4>{name}</h4>
    </div>
    <div className="fl-container">
      {children}
    </div>
  </FieldListSegment>;
}

const FieldLabel = styled.div`
  padding: 0.2em 0.4em;
  margin: 0.2em;
  border-radius: 0.2em;
  background-color: #DFE3E8;
  color: #262626;
`;

interface DraggableFieldsProps {
  fields: Field[];
  onStateChange?: (state: DraggableFieldState) => void
}

export interface DraggableFieldState {
  fields: Field[];
  rows: Field[];
  columns: Field[];
  measures: Field[];
}

const initDraggableState: DraggableFieldState = {
  fields: [],
  rows: [],
  columns: [],
  measures: []
};

const draggableStateKeys = Object.keys(initDraggableState) as Array<keyof DraggableFieldState>;

function reorder (list: Field[], originalIndex: number, targetIndex: number): Field[] {
  const nextList = [...list];
  nextList.splice(originalIndex, 1);
  nextList.splice(targetIndex, 0, list[originalIndex]);
  return nextList;
}
function move (originalList: Field[], originIndex: number, targetList: Field[], targetIndex: number) {
  const newOriginalList = [...originalList];
  const [removed] = newOriginalList.splice(originIndex, 1);
  const newTargetList = [...targetList];
  newTargetList.splice(targetIndex, 0, removed);
  return {
    originList: newOriginalList,
    targetList: newTargetList
  }
}
const DraggableFields = ({ fields = initDraggableState.fields, onStateChange }: DraggableFieldsProps) => {
  const [state, setState] = useState(initDraggableState);
  const notifyStateChange = useEffectEvent((nextState: DraggableFieldState) => {
    onStateChange?.(nextState);
  });
  useEffect(() => {
    setState({
      fields,
      rows: [],
      columns: [],
      measures: []
    });
  }, [fields])
  useEffect(() => {
    notifyStateChange(state);
  }, [state])
  function onDragEnd({ source, destination }: DropResult) {
    if (!destination) {
      return;
    }
    if (destination.droppableId === source.droppableId) {
      if (destination.index === source.index) return;
      setState(state => {
        const listKey = destination.droppableId as keyof DraggableFieldState;
        const newList = reorder(state[listKey], source.index, destination.index);
        return {
          ...state,
          [listKey]: newList
        }
      })
    } else {
      setState(state => {
        const sourceKey = source.droppableId as keyof DraggableFieldState;
        const targetKey = destination.droppableId as keyof DraggableFieldState;
        const { originList, targetList } = move(state[sourceKey], source.index, state[targetKey], destination.index);
        return {
          ...state,
          [sourceKey]: originList,
          [targetKey]: targetList
        }
      })
    }
  }
  return <RootContainer>
    <DragDropContext onDragEnd={onDragEnd}>
      {
        draggableStateKeys.map(dkey => <FieldListContainer name={dkey} key={dkey}>
          <Droppable droppableId={dkey} direction="horizontal">
            {
              (droppable) => <FieldsContainer
                  {...droppable.droppableProps}
                  ref={droppable.innerRef}
                >
                {
                  state[dkey].map((f, index) => <Draggable key={f.id} draggableId={f.id} index={index}>
                  {(provided) => (
                    <FieldLabel
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                    >
                      {f.name}&nbsp;
                      {
                        dkey === 'measures' && <Select
                          options={aggregatorList}
                          value={f.aggName ?? 'sum'}
                          onChange={(value) => {
                            setState(state => ({
                              ...state,
                              measures: state.measures.map(field =>
                                field.id === f.id ? { ...field, aggName: value } : field
                              )
                            }));
                          }}
                          />
                      }
                    </FieldLabel>
                  )}
                </Draggable>)
                }
                {droppable.placeholder}
              </FieldsContainer>
            }
          </Droppable>
        </FieldListContainer>)
        }
    </DragDropContext>
  </RootContainer>
}

export default DraggableFields;
