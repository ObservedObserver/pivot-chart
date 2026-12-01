import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AsyncApp from './async.js';
import SyncApp from './sync.js';

function App() {
  const [page, setPage] = useState<'sync' | 'async'>('sync');

  return (
    <div>
      <div className="ui top attached tabular menu">
        <div className={page === 'sync' ? 'active item' : 'item'} onClick={() => setPage('sync')}>
          Sync Pivot Table
        </div>
        <div className={page === 'async' ? 'active item' : 'item'} onClick={() => setPage('async')}>
          Async Pivot Table (WIP)
        </div>
      </div>
      <div className="ui bottom attached active tab segment">
        {page === 'sync' ? <SyncApp /> : <AsyncApp />}
      </div>
      <div className="ui teal segment">
        <h3 className="ui header">Notes</h3>
        <ul>
          <li>Fields are columns in the original dataset.</li>
          <li>Measures are values to aggregate in the pivot table.</li>
        </ul>
      </div>
    </div>
  );
}

const container = document.getElementById('root');
if (!container) throw new Error('The demo root element is missing.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
