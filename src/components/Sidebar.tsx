import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppContext } from '../contexts/AppContext';
import { QueueInfo } from '../types';
import { Button, Select, Input, Badge, Space, Typography, List } from 'antd';
import { SearchOutlined, CloudServerOutlined, StarFilled, StarOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const AWS_REGIONS = [
  'us-east-1',
  'us-east-2',
  'us-west-1',
  'us-west-2',
  'eu-west-1',
  'eu-central-1',
  'ap-southeast-1',
  'ap-northeast-1',
];

export const Sidebar: React.FC = () => {
  const {
    settings,
    updateSettings,
    selectedQueue,
    setSelectedQueue,
    favorites,
    setFavorites,
    addError,
  } = useAppContext();

  const [profiles, setProfiles] = useState<string[]>([]);
  const [queues, setQueues] = useState<QueueInfo[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDiscovering, setIsDiscovering] = useState(false);

  useEffect(() => {
    loadProfiles();
    loadFavorites();
  }, []);

  const loadProfiles = async () => {
    try {
      const result = await invoke<string[]>('list_aws_profiles');
      setProfiles(result);
    } catch (error) {
      addError({
        timestamp: Date.now(),
        operation: 'Load AWS Profiles',
        message: String(error),
        suggestion: 'Check ~/.aws/credentials file',
      });
    }
  };

  const loadFavorites = async () => {
    try {
      const result = await invoke<any[]>('load_favorites');
      setFavorites(result);
    } catch (error) {
      console.error('Failed to load favorites:', error);
    }
  };

  const discoverQueues = async () => {
    setIsDiscovering(true);
    try {
      const result = await invoke<QueueInfo[]>('list_queues', {
        profile: settings.profile,
        region: settings.region,
      });
      console.log('Discovered queues:', result);
      console.log('Queue count:', result.length);
      setQueues(result);
    } catch (error) {
      console.error('Error discovering queues:', error);
      addError({
        timestamp: Date.now(),
        operation: 'Discover Queues',
        message: String(error),
        suggestion: 'Verify AWS credentials and region',
      });
    } finally {
      setIsDiscovering(false);
    }
  };

  const toggleFavorite = async (queue: QueueInfo) => {
    const isFavorite = favorites.some((f) => f.url === queue.url);

    try {
      if (isFavorite) {
        await invoke('remove_favorite', { queueUrl: queue.url });
      } else {
        await invoke('save_favorite_queue', {
          queue: {
            name: queue.name,
            url: queue.url,
            region: queue.region,
            profile: settings.profile,
          },
        });
      }
      await loadFavorites();
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  const filteredQueues = queues.filter((q) =>
    q.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-gradient-to-b from-violet-50 via-fuchsia-50 to-pink-50 border-r border-gray-200 flex flex-col h-screen" style={{ overflow: 'hidden', width: '100%', boxShadow: '4px 0 20px rgba(0, 0, 0, 0.08)' }}>
      <div style={{ padding: '24px', background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.85) 100%)', borderBottom: '1px solid rgba(139, 92, 246, 0.1)' }}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 flex items-center justify-center shadow-2xl">
                <CloudServerOutlined style={{ fontSize: 24, color: 'white' }} />
              </div>
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 blur-lg opacity-50"></div>
            </div>
            <div>
              <Title level={4} style={{ margin: 0, background: 'linear-gradient(90deg, #7c3aed 0%, #d946ef 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 700 }}>
                SQS Viewer
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>Amazon Web Services</Text>
            </div>
          </div>

          <div>
            <Text strong style={{ fontSize: 12, display: 'block', marginBottom: 8, background: 'linear-gradient(90deg, #4f46e5 0%, #7c3aed 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              AWS Profile
            </Text>
            <Select
              value={settings.profile}
              onChange={(value) => updateSettings({ profile: value })}
              style={{ width: '100%' }}
              size="large"
              options={profiles.map(p => ({ label: p, value: p }))}
            />
          </div>

          <div>
            <Text strong style={{ fontSize: 12, display: 'block', marginBottom: 8, background: 'linear-gradient(90deg, #2563eb 0%, #06b6d4 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              AWS Region
            </Text>
            <Select
              value={settings.region}
              onChange={(value) => updateSettings({ region: value })}
              style={{ width: '100%' }}
              size="large"
              options={AWS_REGIONS.map(r => ({ label: r, value: r }))}
            />
          </div>

          <div>
            <Text strong style={{ fontSize: 12, display: 'block', marginBottom: 8, background: 'linear-gradient(90deg, #059669 0%, #10b981 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Visibility Timeout
            </Text>
            <Select
              value={settings.visibilityTimeout}
              onChange={(value) => updateSettings({ visibilityTimeout: value })}
              style={{ width: '100%' }}
              size="large"
              options={[
                { label: '1 second', value: 1 },
                { label: '5 seconds', value: 5 },
                { label: '10 seconds', value: 10 },
                { label: '30 seconds', value: 30 },
              ]}
            />
          </div>

          <Button
            type="primary"
            size="large"
            block
            onClick={discoverQueues}
            loading={isDiscovering}
            icon={isDiscovering ? null : <SearchOutlined />}
            style={{
              height: 48,
              background: 'linear-gradient(90deg, #7c3aed 0%, #a855f7 50%, #d946ef 100%)',
              border: 'none',
              fontWeight: 700,
              fontSize: 15,
              boxShadow: '0 10px 40px rgba(168, 85, 247, 0.4)'
            }}
          >
            {isDiscovering ? 'Discovering...' : 'Discover Queues'}
          </Button>
        </Space>
      </div>

      {favorites.length > 0 && (
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid rgba(251, 191, 36, 0.2)',
          background: 'linear-gradient(90deg, rgba(254, 243, 199, 0.5) 0%, rgba(254, 215, 170, 0.5) 100%)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Space>
              <StarFilled style={{ fontSize: 16, color: '#f59e0b' }} />
              <Text strong style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Favorites</Text>
            </Space>
            <Badge count={favorites.length} style={{ backgroundColor: '#f59e0b' }} />
          </div>
          <List
            size="small"
            dataSource={favorites}
            renderItem={(fav) => (
              <List.Item
                onClick={() => setSelectedQueue({ name: fav.name, url: fav.url, region: fav.region, arn: '' })}
                style={{
                  padding: '12px 16px',
                  marginBottom: 8,
                  borderRadius: 16,
                  cursor: 'pointer',
                  background: 'white',
                  border: '2px solid rgba(251, 191, 36, 0.3)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  transition: 'all 0.3s'
                }}
                className="hover:shadow-lg"
                actions={[
                  <StarFilled
                    key="star"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite({ name: fav.name, url: fav.url, region: fav.region, arn: '' });
                    }}
                    style={{ fontSize: 18, color: '#f59e0b' }}
                  />
                ]}
              >
                <Text strong style={{ color: '#92400e' }}>{fav.name}</Text>
              </List.Item>
            )}
          />
        </div>
      )}

      {queues.length > 0 && (
        <div className="flex-1" style={{ overflow: 'auto', padding: '20px 24px' }}>
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Input
              placeholder="Search queues..."
              prefix={<SearchOutlined style={{ color: '#a78bfa' }} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              size="large"
              style={{ borderRadius: 12, borderColor: '#ddd6fe', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                <Text strong style={{ background: 'linear-gradient(90deg, #7c3aed 0%, #a855f7 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  {filteredQueues.length}
                </Text> of {queues.length} queues
              </Text>
              {filteredQueues.length !== queues.length && (
                <Badge count="Filtered" style={{ backgroundColor: '#ec4899' }} />
              )}
            </div>
          </Space>

          <List
            style={{ marginTop: 16 }}
            size="small"
            dataSource={filteredQueues}
            renderItem={(queue, index) => {
              const gradients = [
                'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
                'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
                'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
                'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
                'linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)',
              ];
              const gradient = gradients[index % gradients.length];
              const isSelected = selectedQueue?.url === queue.url;

              return (
                <List.Item
                  onClick={() => setSelectedQueue(queue)}
                  style={{
                    padding: '12px 16px',
                    marginBottom: 8,
                    borderRadius: 16,
                    cursor: 'pointer',
                    background: isSelected ? gradient : 'white',
                    border: isSelected ? 'none' : '2px solid #e5e7eb',
                    boxShadow: isSelected ? '0 8px 24px rgba(124, 58, 237, 0.3)' : '0 2px 8px rgba(0,0,0,0.04)',
                    transition: 'all 0.3s',
                    color: isSelected ? 'white' : 'inherit'
                  }}
                  className="hover:shadow-lg"
                  actions={[
                    favorites.some((f) => f.url === queue.url) ? (
                      <StarFilled
                        key="star"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(queue);
                        }}
                        style={{ fontSize: 18, color: '#fbbf24' }}
                      />
                    ) : (
                      <StarOutlined
                        key="star"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(queue);
                        }}
                        style={{ fontSize: 18, color: isSelected ? 'rgba(255,255,255,0.6)' : '#d1d5db' }}
                      />
                    )
                  ]}
                >
                  <Text strong style={{ color: isSelected ? 'white' : '#1f2937' }}>{queue.name}</Text>
                </List.Item>
              );
            }}
          />
        </div>
      )}
    </div>
  );
};
