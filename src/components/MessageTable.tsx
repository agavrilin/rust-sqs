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
    <div className="flex-1 flex flex-col bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50">
      <div className="border-b border-white/50 bg-white/80 backdrop-blur-xl p-5 space-y-3 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 bg-clip-text text-transparent">{selectedQueue.name}</h2>
            {queueStats && (
              <div className="flex gap-2 mt-3">
                <Badge className="bg-gradient-to-r from-emerald-400 to-teal-500 text-white shadow-lg hover:shadow-xl transition-shadow">
                  <span className="font-mono font-bold">{queueStats.approximate_messages}</span> Available
                </Badge>
                <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg hover:shadow-xl transition-shadow">
                  <span className="font-mono font-bold">{queueStats.approximate_messages_not_visible}</span> In Flight
                </Badge>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl border-0 shadow-lg text-white">
              <label className="text-sm font-bold">Batch:</label>
              <select
                value={settings.batchSize}
                onChange={(e) =>
                  updateSettings({ batchSize: Number(e.target.value) })
                }
                className="px-2 py-1 border-0 bg-white/20 backdrop-blur-sm rounded-lg text-sm focus:outline-none font-bold text-white"
              >
                {[1, 2, 5, 10].map((size) => (
                  <option key={size} value={size} className="text-macos-gray-900">
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <Button
              onClick={loadMessages}
              disabled={loading}
              className="shadow-xl bg-gradient-to-r from-blue-500 via-cyan-500 to-teal-500 hover:from-blue-600 hover:via-cyan-600 hover:to-teal-600 border-0 text-white font-bold"
            >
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

            <label className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-xl cursor-pointer hover:from-emerald-500 hover:to-teal-600 transition-all shadow-lg hover:shadow-xl">
              <input
                type="checkbox"
                checked={settings.pollingEnabled}
                onChange={(e) =>
                  updateSettings({ pollingEnabled: e.target.checked })
                }
                className="w-4 h-4 text-white rounded focus:ring-2 focus:ring-white"
              />
              <span className="text-sm font-bold text-white">Auto-poll</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-6">
        {loading && paginatedMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-400 via-fuchsia-400 to-pink-400 flex items-center justify-center shadow-2xl">
                <Loader2 className="w-10 h-10 text-white animate-spin" />
              </div>
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-violet-400 via-fuchsia-400 to-pink-400 blur-xl opacity-50 animate-pulse"></div>
            </div>
            <span className="text-lg text-macos-gray-700 font-semibold">Loading messages...</span>
          </div>
        ) : paginatedMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div className="relative">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-400 via-cyan-400 to-teal-400 flex items-center justify-center shadow-2xl">
                <Inbox className="w-12 h-12 text-white" />
              </div>
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-400 via-cyan-400 to-teal-400 blur-2xl opacity-40"></div>
            </div>
            <p className="text-lg text-macos-gray-700 font-semibold">No messages loaded</p>
            <p className="text-sm text-macos-gray-500">Click "Load Messages" to fetch messages from the queue</p>
          </div>
        ) : (
          <div className="grid gap-4 auto-rows-max">
            {paginatedMessages.map((msg, index) => {
              const colors = [
                'from-violet-400 to-purple-600',
                'from-blue-400 to-cyan-600',
                'from-emerald-400 to-teal-600',
                'from-amber-400 to-orange-600',
                'from-rose-400 to-pink-600',
                'from-indigo-400 to-blue-600',
              ];
              const gradientColor = colors[index % colors.length];

              return (
                <div
                  key={msg.message_id}
                  onClick={() => onSelectMessage(msg)}
                  className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all cursor-pointer border border-macos-gray-200 overflow-hidden"
                >
                  <div className={`h-2 bg-gradient-to-r ${gradientColor}`}></div>
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${gradientColor} shadow-lg`}></div>
                          <span className="text-xs font-bold text-macos-gray-500 uppercase tracking-wider">Message ID</span>
                        </div>
                        <p className="text-sm font-mono text-macos-gray-700 break-all">{msg.message_id}</p>
                      </div>
                      <Badge className={`bg-gradient-to-r ${gradientColor} text-white shadow-lg flex-shrink-0`}>
                        {Object.keys(msg.attributes).length} attrs
                      </Badge>
                    </div>

                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-gradient-to-r from-pink-400 to-rose-600 shadow-lg"></div>
                        <span className="text-xs font-bold text-macos-gray-500 uppercase tracking-wider">Timestamp</span>
                      </div>
                      <p className="text-sm text-macos-gray-700 font-medium">
                        {format(msg.sent_timestamp, 'MMM dd, yyyy • HH:mm:ss')}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-400 to-blue-600 shadow-lg"></div>
                        <span className="text-xs font-bold text-macos-gray-500 uppercase tracking-wider">Message Body</span>
                      </div>
                      <div className="bg-gradient-to-br from-macos-gray-50 to-macos-gray-100/50 rounded-xl p-4 border border-macos-gray-200">
                        <p className="text-sm text-macos-gray-800 line-clamp-3 whitespace-pre-wrap break-words">
                          {msg.body}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-white/50 bg-white/80 backdrop-blur-xl p-5 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <Badge className="font-mono bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg font-bold">
            {currentPage * pageSize + 1}-{Math.min((currentPage + 1) * pageSize, filteredMessages.length)}
          </Badge>
          <span className="text-sm text-macos-gray-600">
            of <span className="font-bold text-transparent bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text">{filteredMessages.length}</span> messages
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
            disabled={currentPage === 0}
            className="bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white border-0 shadow-lg font-bold"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </Button>
          <Button
            size="sm"
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
            className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white border-0 shadow-lg font-bold"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
