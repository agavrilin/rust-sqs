import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { format } from 'date-fns';
import { useAppContext } from '../contexts/AppContext';
import { SqsMessage } from '../types';
import { Button, Badge, Card, Switch, Space, Typography, Spin, Empty } from 'antd';
import { ReloadOutlined, LeftOutlined, RightOutlined, InboxOutlined } from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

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
        visibilityTimeout: settings.visibilityTimeout,
      });

      setMessages((prev) => [...newMessages, ...prev]);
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
            <InboxOutlined style={{ fontSize: 40, color: '#9ca3af' }} />
          </div>
          <p className="text-macos-gray-500 font-medium">Select a queue to view messages</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50" style={{ overflow: 'hidden' }}>
      <div className="border-b border-white/50 bg-white/80 backdrop-blur-xl" style={{ padding: '24px 32px', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)', zIndex: 10, position: 'relative' }}>
        <div className="flex items-center justify-between">
          <Space direction="vertical" size="small">
            <Title level={2} style={{ margin: 0, background: 'linear-gradient(90deg, #7c3aed 0%, #a855f7 50%, #d946ef 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {selectedQueue.name}
            </Title>
            {queueStats && (
              <Space>
                <Badge
                  count={`${queueStats.approximate_messages} Available`}
                  style={{ background: 'linear-gradient(90deg, #10b981 0%, #14b8a6 100%)', boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)' }}
                />
                <Badge
                  count={`${queueStats.approximate_messages_not_visible} In Flight`}
                  style={{ background: 'linear-gradient(90deg, #f59e0b 0%, #f97316 100%)', boxShadow: '0 2px 8px rgba(245, 158, 11, 0.3)' }}
                />
              </Space>
            )}
          </Space>

          <Space size="middle">
            <Button
              onClick={loadMessages}
              disabled={loading}
              loading={loading}
              icon={!loading && <ReloadOutlined />}
              size="large"
              style={{
                background: 'linear-gradient(90deg, #3b82f6 0%, #06b6d4 50%, #14b8a6 100%)',
                border: 'none',
                color: 'white',
                fontWeight: 'bold',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                height: 48
              }}
            >
              Load Messages
            </Button>

            <div style={{
              padding: '12px 20px',
              background: 'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
              height: 48
            }}>
              <Text strong style={{ color: 'white', whiteSpace: 'nowrap' }}>Auto-poll</Text>
              <Switch
                checked={settings.pollingEnabled}
                onChange={(checked) => updateSettings({ pollingEnabled: checked })}
              />
            </div>
          </Space>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50" style={{ padding: '32px' }}>
        {loading && paginatedMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <Spin size="large" />
            <Text type="secondary" style={{ fontSize: 16 }}>Loading messages...</Text>
          </div>
        ) : paginatedMessages.length === 0 ? (
          <Empty
            image={<InboxOutlined style={{ fontSize: 80, color: '#06b6d4' }} />}
            description={
              <Space direction="vertical">
                <Text strong style={{ fontSize: 16 }}>No messages loaded</Text>
                <Text type="secondary">Click "Load Messages" to fetch messages from the queue</Text>
              </Space>
            }
          />
        ) : (
          <div className="grid auto-rows-max" style={{ gap: '20px' }}>
            {paginatedMessages.map((msg, index) => {
              const gradients = [
                { from: '#8b5cf6', to: '#9333ea' }, // violet to purple
                { from: '#3b82f6', to: '#06b6d4' }, // blue to cyan
                { from: '#10b981', to: '#14b8a6' }, // emerald to teal
                { from: '#f59e0b', to: '#f97316' }, // amber to orange
                { from: '#ec4899', to: '#f43f5e' }, // rose to pink
                { from: '#6366f1', to: '#3b82f6' }, // indigo to blue
              ];
              const gradient = gradients[index % gradients.length];

              return (
                <Card
                  key={msg.message_id}
                  onClick={() => onSelectMessage(msg)}
                  hoverable
                  style={{
                    borderTop: `4px solid ${gradient.from}`,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  }}
                >
                  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Space direction="vertical" size="small" style={{ flex: 1 }}>
                        <Text type="secondary" strong style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>
                          Message ID
                        </Text>
                        <Paragraph
                          code
                          copyable
                          style={{ fontSize: 12, margin: 0, wordBreak: 'break-all' }}
                        >
                          {msg.message_id}
                        </Paragraph>
                      </Space>
                      <Badge
                        count={`${Object.keys(msg.attributes).length} attrs`}
                        style={{ background: `linear-gradient(90deg, ${gradient.from} 0%, ${gradient.to} 100%)` }}
                      />
                    </div>

                    <div>
                      <Text type="secondary" strong style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 8 }}>
                        Timestamp
                      </Text>
                      <Text strong>{format(msg.sent_timestamp, 'MMM dd, yyyy • HH:mm:ss')}</Text>
                    </div>

                    <div>
                      <Text type="secondary" strong style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 8 }}>
                        Message Body
                      </Text>
                      <Paragraph
                        style={{
                          background: '#f9fafb',
                          padding: 16,
                          borderRadius: 8,
                          margin: 0,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          maxHeight: 100,
                          overflow: 'hidden',
                        }}
                      >
                        {msg.body}
                      </Paragraph>
                    </div>
                  </Space>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-white/50 bg-white/80 backdrop-blur-xl flex items-center justify-between shadow-lg" style={{ padding: '20px 32px' }}>
        <Space>
          <Badge
            count={`${currentPage * pageSize + 1}-${Math.min((currentPage + 1) * pageSize, filteredMessages.length)}`}
            style={{ background: 'linear-gradient(90deg, #7c3aed 0%, #a855f7 100%)', fontFamily: 'monospace', fontWeight: 'bold' }}
          />
          <Text type="secondary">
            of <Text strong style={{ background: 'linear-gradient(90deg, #ec4899 0%, #f43f5e 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{filteredMessages.length}</Text> messages
          </Text>
        </Space>
        <Space>
          <Button
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
            disabled={currentPage === 0}
            icon={<LeftOutlined />}
            style={{
              background: 'linear-gradient(90deg, #ec4899 0%, #f43f5e 100%)',
              border: 'none',
              color: 'white',
              fontWeight: 'bold',
              boxShadow: '0 4px 12px rgba(236, 72, 153, 0.3)'
            }}
          >
            Previous
          </Button>
          <Button
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
            icon={<RightOutlined />}
            iconPosition="end"
            style={{
              background: 'linear-gradient(90deg, #3b82f6 0%, #06b6d4 100%)',
              border: 'none',
              color: 'white',
              fontWeight: 'bold',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
            }}
          >
            Next
          </Button>
        </Space>
      </div>
    </div>
  );
};
