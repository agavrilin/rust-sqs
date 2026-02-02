import { useState, useEffect } from 'react';
import { ConfigProvider } from 'antd';
import { AppProvider } from './contexts/AppContext';
import { Sidebar } from './components/Sidebar';
import { MessageTable } from './components/MessageTable';
import { MessageDetail } from './components/MessageDetail';
import { ErrorPanel } from './components/ErrorPanel';
import { SqsMessage } from './types';
import { theme } from './theme';

function AppContent() {
  const [selectedMessage, setSelectedMessage] = useState<SqsMessage | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [isResizing, setIsResizing] = useState(false);

  const startResizing = () => setIsResizing(true);
  const stopResizing = () => setIsResizing(false);

  const resize = (e: MouseEvent) => {
    if (isResizing) {
      const newWidth = e.clientX;
      if (newWidth >= 250 && newWidth <= 600) {
        setSidebarWidth(newWidth);
      }
    }
  };

  useEffect(() => {
    document.addEventListener('mousemove', resize);
    document.addEventListener('mouseup', stopResizing);
    return () => {
      document.removeEventListener('mousemove', resize);
      document.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing]);

  return (
    <div className="flex h-screen" style={{ overflow: 'hidden' }}>
      <div style={{ width: sidebarWidth, position: 'relative', flexShrink: 0, overflow: 'hidden' }}>
        <Sidebar />
        <div
          onMouseDown={startResizing}
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 4,
            cursor: 'col-resize',
            background: isResizing ? 'rgba(124, 58, 237, 0.5)' : 'transparent',
            transition: 'background 0.2s',
            zIndex: 10,
          }}
          onMouseEnter={(e) => {
            if (!isResizing) {
              e.currentTarget.style.background = 'rgba(124, 58, 237, 0.2)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isResizing) {
              e.currentTarget.style.background = 'transparent';
            }
          }}
        />
      </div>
      <div className="flex-1 flex flex-col" style={{ overflow: 'hidden' }}>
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
    <ConfigProvider theme={theme}>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ConfigProvider>
  );
}

export default App;
