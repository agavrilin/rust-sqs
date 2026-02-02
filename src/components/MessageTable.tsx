import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { format } from 'date-fns';
import { useAppContext } from '../contexts/AppContext';
import { SqsMessage } from '../types';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Loader2, RefreshCw, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';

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
      <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-macos-gray-50 to-white">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-macos-blue/20 to-macos-purple/20 flex items-center justify-center">
            <Inbox className="w-10 h-10 text-macos-gray-400" />
          </div>
          <p className="text-macos-gray-500 font-medium">Select a queue to view messages</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      <div className="border-b border-macos-gray-200 bg-gradient-to-r from-white to-macos-gray-50/50 p-5 space-y-3 shadow-sm backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-macos-gray-900">{selectedQueue.name}</h2>
            {queueStats && (
              <div className="flex gap-2 mt-2">
                <Badge variant="success" className="shadow-sm">
                  <span className="font-mono">{queueStats.approximate_messages}</span> Available
                </Badge>
                <Badge variant="warning" className="shadow-sm">
                  <span className="font-mono">{queueStats.approximate_messages_not_visible}</span> In Flight
                </Badge>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-macos-gray-300 shadow-sm">
              <label className="text-sm font-semibold text-macos-gray-700">Batch:</label>
              <select
                value={settings.batchSize}
                onChange={(e) =>
                  updateSettings({ batchSize: Number(e.target.value) })
                }
                className="px-2 py-1 border-0 bg-transparent text-sm focus:outline-none font-medium text-macos-gray-900"
              >
                {[1, 2, 5, 10].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <Button onClick={loadMessages} disabled={loading} className="shadow-lg">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Load Messages
                </>
              )}
            </Button>

            <label className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-macos-green/10 to-macos-teal/10 rounded-lg cursor-pointer hover:from-macos-green/20 hover:to-macos-teal/20 transition-all border border-macos-green/30 shadow-sm">
              <input
                type="checkbox"
                checked={settings.pollingEnabled}
                onChange={(e) =>
                  updateSettings({ pollingEnabled: e.target.checked })
                }
                className="w-4 h-4 text-macos-green rounded focus:ring-2 focus:ring-macos-green"
              />
              <span className="text-sm font-semibold text-macos-green">Auto-poll</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-macos-gray-50/30">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-macos-gray-100 to-macos-gray-50 sticky top-0 backdrop-blur-sm shadow-sm z-10">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-bold text-macos-gray-700 uppercase tracking-wider">Message ID</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-macos-gray-700 uppercase tracking-wider">Timestamp</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-macos-gray-700 uppercase tracking-wider">Body Preview</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-macos-gray-700 uppercase tracking-wider">Attributes</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-macos-gray-200">
            {loading && paginatedMessages.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <Loader2 className="w-8 h-8 text-macos-blue animate-spin" />
                    <span className="text-macos-gray-600 font-medium">Loading messages...</span>
                  </div>
                </td>
              </tr>
            ) : paginatedMessages.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-macos-blue/10 to-macos-purple/10 flex items-center justify-center">
                      <Inbox className="w-8 h-8 text-macos-gray-400" />
                    </div>
                    <p className="text-macos-gray-500 font-medium">No messages loaded</p>
                    <p className="text-sm text-macos-gray-400">Click "Load Messages" to fetch messages from the queue</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedMessages.map((msg) => (
                <tr
                  key={msg.message_id}
                  onClick={() => onSelectMessage(msg)}
                  className="hover:bg-gradient-to-r hover:from-macos-blue/5 hover:to-macos-indigo/5 cursor-pointer transition-all group"
                >
                  <td className="px-6 py-4 text-sm font-mono text-macos-gray-600 truncate max-w-xs group-hover:text-macos-blue">
                    {msg.message_id}
                  </td>
                  <td className="px-6 py-4 text-sm text-macos-gray-700">
                    {format(msg.sent_timestamp, 'yyyy-MM-dd HH:mm:ss')}
                  </td>
                  <td className="px-6 py-4 text-sm text-macos-gray-800 truncate max-w-md">
                    {msg.body.substring(0, 100)}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <Badge variant="secondary" className="font-mono">
                      {Object.keys(msg.attributes).length}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="border-t border-macos-gray-200 bg-white p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono">
            {currentPage * pageSize + 1}-{Math.min((currentPage + 1) * pageSize, filteredMessages.length)}
          </Badge>
          <span className="text-sm text-macos-gray-500">
            of <span className="font-semibold text-macos-gray-700">{filteredMessages.length}</span> messages
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
            disabled={currentPage === 0}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
