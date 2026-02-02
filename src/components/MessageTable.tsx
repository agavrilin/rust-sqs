import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { format } from 'date-fns';
import { useAppContext } from '../contexts/AppContext';
import { SqsMessage } from '../types';

export const MessageTable: React.FC<{
  onSelectMessage: (message: SqsMessage) => void;
}> = ({ onSelectMessage }) => {
  const {
    settings,
    updateSettings,
    selectedQueue,
    queueStats,
    setQueueStats,
    messages,
    setMessages,
    filters,
    addError,
    loading,
    setLoading,
  } = useAppContext();

  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 25;

  useEffect(() => {
    if (selectedQueue) {
      // Clear previous queue's messages
      setMessages([]);
      setCurrentPage(0);
      loadQueueStats();
    }
  }, [selectedQueue]);

  useEffect(() => {
    let interval: number | undefined;

    if (settings.pollingEnabled && selectedQueue) {
      interval = window.setInterval(() => {
        loadMessages();
      }, settings.pollingInterval * 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [settings.pollingEnabled, settings.pollingInterval, selectedQueue]);

  const loadQueueStats = async () => {
    if (!selectedQueue) return;

    try {
      const stats = await invoke<any>('get_queue_attributes', {
        profile: settings.profile,
        region: settings.region,
        queueUrl: selectedQueue.url,
      });
      setQueueStats(stats);
    } catch (error) {
      console.error('Failed to load queue stats:', error);
    }
  };

  const loadMessages = async () => {
    if (!selectedQueue) return;

    setLoading(true);
    try {
      const newMessages = await invoke<SqsMessage[]>('receive_messages', {
        profile: settings.profile,
        region: settings.region,
        queueUrl: selectedQueue.url,
        maxMessages: settings.batchSize,
        waitTime: 5,
      });

      setMessages((prev) => [...prev, ...newMessages]);
      await loadQueueStats();
    } catch (error) {
      addError({
        timestamp: Date.now(),
        operation: `Load messages from ${selectedQueue.name}`,
        message: String(error),
        suggestion: 'Check queue permissions and network connection',
      });
    } finally {
      setLoading(false);
    }
  };

  const filterMessages = (): SqsMessage[] => {
    let filtered = messages;

    if (filters.textSearch) {
      const search = filters.textSearch.toLowerCase();
      filtered = filtered.filter((m) =>
        m.body.toLowerCase().includes(search)
      );
    }

    if (Object.keys(filters.attributeFilters).length > 0) {
      filtered = filtered.filter((m) =>
        Object.entries(filters.attributeFilters).every(
          ([key, value]) => m.attributes[key] === value
        )
      );
    }

    return filtered;
  };

  const filteredMessages = filterMessages();
  const paginatedMessages = filteredMessages.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize
  );
  const totalPages = Math.ceil(filteredMessages.length / pageSize);

  if (!selectedQueue) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        Select a queue to view messages
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="border-b bg-white p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">{selectedQueue.name}</h2>
            {queueStats && (
              <div className="flex gap-3 mt-1">
                <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                  Available: {queueStats.approximate_messages}
                </span>
                <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full">
                  In Flight: {queueStats.approximate_messages_not_visible}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Batch:</label>
              <select
                value={settings.batchSize}
                onChange={(e) =>
                  updateSettings({ batchSize: Number(e.target.value) })
                }
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {[1, 2, 5, 10].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={loadMessages}
              disabled={loading}
              className="px-4 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium shadow-sm"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Loading...
                </span>
              ) : (
                'Load Messages'
              )}
            </button>

            <label className="flex items-center space-x-2 px-3 py-1.5 bg-gray-100 rounded-md cursor-pointer hover:bg-gray-200 transition-colors">
              <input
                type="checkbox"
                checked={settings.pollingEnabled}
                onChange={(e) =>
                  updateSettings({ pollingEnabled: e.target.checked })
                }
                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Auto-poll</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              <th className="px-4 py-2 text-left">Message ID</th>
              <th className="px-4 py-2 text-left">Timestamp</th>
              <th className="px-4 py-2 text-left">Body Preview</th>
              <th className="px-4 py-2 text-left">Attributes</th>
            </tr>
          </thead>
          <tbody>
            {loading && paginatedMessages.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center">
                  <div className="flex items-center justify-center gap-2 text-gray-500">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Loading messages...
                  </div>
                </td>
              </tr>
            ) : paginatedMessages.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  No messages loaded. Click "Load Messages" to fetch messages from the queue.
                </td>
              </tr>
            ) : (
              paginatedMessages.map((msg) => (
                <tr
                  key={msg.message_id}
                  onClick={() => onSelectMessage(msg)}
                  className="border-b hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-2 text-sm font-mono truncate max-w-xs">
                    {msg.message_id}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    {format(msg.sent_timestamp, 'yyyy-MM-dd HH:mm:ss')}
                  </td>
                  <td className="px-4 py-2 text-sm truncate max-w-md">
                    {msg.body.substring(0, 100)}
                  </td>
                  <td className="px-4 py-2 text-sm">
                    <span className="px-2 py-1 bg-gray-200 rounded text-xs">
                      {Object.keys(msg.attributes).length}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="border-t p-4 flex items-center justify-between">
        <div className="text-sm text-gray-600">
          Showing {currentPage * pageSize + 1}-
          {Math.min((currentPage + 1) * pageSize, filteredMessages.length)} of{' '}
          {filteredMessages.length}
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
            disabled={currentPage === 0}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
