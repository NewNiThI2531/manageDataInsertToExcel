import React, { useState } from 'react';
import Bar from './navbar/bar';
import RecordData from './manageData/RecordData';
import ShowData from './manageData/ShowData';
import './App.css';
import { useEffect } from 'react';
export default function App() {
  const [page, setPage] = useState<'record' | 'show'>('record');

  useEffect(() => {
    document.title = 'Manage Patient';
  }, []);

  return (
    <div className="container">
      <Bar
        current={page}
        onGoRecord={() => setPage('record')}
        onGoShow={() => setPage('show')}
      />

      {page === 'record' ? <RecordData /> : <ShowData />}
    </div>
  );
}