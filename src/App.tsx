import React from 'react';

import './App.css';
import ChatBot from './ChatBot';

function App() {
  return (
    <div className="App" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <ChatBot />
    </div>
  );
}

export default App;
