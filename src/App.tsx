import { useState } from 'react';
import { AppProvider } from './contexts/AppContext';
import { Sidebar } from './components/Sidebar';
import { MessageTable } from './components/MessageTable';
import { MessageDetail } from './components/MessageDetail';
import { ErrorPanel } from './components/ErrorPanel';
import { SqsMessage } from './types';

function AppContent() {
  const [selectedMessage, setSelectedMessage] = useState<SqsMessage | null>(null);

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <MessageTable onSelectMessage={setSelectedMessage} />
        <ErrorPanel />
      </div>
      {selectedMessage && (
        <MessageDetail
          message={selectedMessage}
          onClose={() => setSelectedMessage(null)}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
