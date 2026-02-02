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
    <div className="w-72 bg-gray-50 border-r border-gray-200 flex flex-col h-screen">
      <div className="p-4 space-y-3 bg-white border-b border-gray-200 shadow-sm">
        <h2 className="text-lg font-bold text-gray-800 mb-3">AWS SQS Viewer</h2>
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Profile</label>
          <select
            value={settings.profile}
            onChange={(e) => updateSettings({ profile: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {profiles.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Region</label>
          <select
            value={settings.region}
            onChange={(e) => updateSettings({ region: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          disabled={isDiscovering}
          className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
        >
          {isDiscovering ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Discovering...
            </span>
          ) : (
            'Discover Queues'
          )}
        </button>
      </div>

      {favorites.length > 0 && (
        <div className="px-4 py-3 border-b border-gray-200">
          <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">⭐ Favorites</h3>
          <div className="space-y-1.5">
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
                className="px-3 py-2 text-sm bg-white rounded-md cursor-pointer hover:bg-blue-50 hover:border-blue-200 flex items-center justify-between transition-colors border border-gray-200 shadow-sm"
              >
                <span className="truncate font-medium text-gray-700">{fav.name}</span>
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
                  className="text-yellow-500 hover:text-yellow-600 transition-colors text-lg"
                >
                  ★
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {queues.length > 0 && (
        <div className="px-4 py-3 flex-1 overflow-y-auto">
          <div className="mb-3">
            <input
              type="text"
              placeholder="🔍 Search queues..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="text-xs text-gray-500 mt-1">
              {filteredQueues.length} of {queues.length} queues
            </div>
          </div>
          <div className="space-y-1.5">
            {filteredQueues.map((queue) => (
              <div
                key={queue.url}
                onClick={() => setSelectedQueue(queue)}
                className={`px-3 py-2 text-sm rounded-md cursor-pointer flex items-center justify-between transition-colors ${
                  selectedQueue?.url === queue.url
                    ? 'bg-blue-100 border-blue-300 shadow-sm'
                    : 'bg-white hover:bg-gray-100 border-gray-200'
                } border`}
              >
                <span className="truncate font-medium text-gray-700">{queue.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(queue);
                  }}
                  className={`transition-colors text-lg ${
                    favorites.some((f) => f.url === queue.url)
                      ? 'text-yellow-500 hover:text-yellow-600'
                      : 'text-gray-300 hover:text-gray-400'
                  }`}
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
