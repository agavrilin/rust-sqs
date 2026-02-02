import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppContext } from '../contexts/AppContext';
import { QueueInfo } from '../types';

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
    <div className="w-64 bg-gray-100 border-r border-gray-300 flex flex-col h-screen">
      <div className="p-4 space-y-3">
        <div>
          <label className="block text-sm font-medium mb-1">Profile</label>
          <select
            value={settings.profile}
            onChange={(e) => updateSettings({ profile: e.target.value })}
            className="w-full px-2 py-1 border rounded"
          >
            {profiles.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Region</label>
          <select
            value={settings.region}
            onChange={(e) => updateSettings({ region: e.target.value })}
            className="w-full px-2 py-1 border rounded"
          >
            {AWS_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={discoverQueues}
          className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600"
        >
          Discover Queues
        </button>
      </div>

      {favorites.length > 0 && (
        <div className="px-4 py-2">
          <h3 className="text-sm font-semibold mb-2">Favorites</h3>
          <div className="space-y-1">
            {favorites.map((fav) => (
              <div
                key={fav.url}
                onClick={() =>
                  setSelectedQueue({
                    name: fav.name,
                    url: fav.url,
                    region: fav.region,
                    arn: '',
                  })
                }
                className="px-2 py-1 text-sm bg-white rounded cursor-pointer hover:bg-gray-50 flex items-center justify-between"
              >
                <span className="truncate">{fav.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite({
                      name: fav.name,
                      url: fav.url,
                      region: fav.region,
                      arn: '',
                    });
                  }}
                  className="text-yellow-500"
                >
                  ★
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {queues.length > 0 && (
        <div className="px-4 py-2 flex-1 overflow-y-auto">
          <input
            type="text"
            placeholder="Search queues..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-2 py-1 mb-2 border rounded text-sm"
          />
          <div className="space-y-1">
            {filteredQueues.map((queue) => (
              <div
                key={queue.url}
                onClick={() => setSelectedQueue(queue)}
                className={`px-2 py-1 text-sm rounded cursor-pointer flex items-center justify-between ${
                  selectedQueue?.url === queue.url
                    ? 'bg-blue-100'
                    : 'bg-white hover:bg-gray-50'
                }`}
              >
                <span className="truncate">{queue.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(queue);
                  }}
                  className={
                    favorites.some((f) => f.url === queue.url)
                      ? 'text-yellow-500'
                      : 'text-gray-300'
                  }
                >
                  ★
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
