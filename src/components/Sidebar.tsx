import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppContext } from '../contexts/AppContext';
import { QueueInfo } from '../types';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Loader2, Star, Search, Cloud } from 'lucide-react';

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
    <div className="w-80 bg-gradient-to-b from-macos-gray-50 to-white border-r border-macos-gray-200 flex flex-col h-screen backdrop-blur-xl">
      <div className="p-5 space-y-4 bg-white/80 backdrop-blur-md border-b border-macos-gray-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-macos-blue to-macos-purple flex items-center justify-center shadow-lg">
            <Cloud className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-macos-gray-900">SQS Viewer</h2>
            <p className="text-xs text-macos-gray-500">Amazon Web Services</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-macos-gray-600 mb-1.5">AWS Profile</label>
            <select
              value={settings.profile}
              onChange={(e) => updateSettings({ profile: e.target.value })}
              className="w-full px-3 py-2.5 border border-macos-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-macos-blue focus:border-transparent bg-white shadow-sm transition-all"
            >
              {profiles.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-macos-gray-600 mb-1.5">AWS Region</label>
            <select
              value={settings.region}
              onChange={(e) => updateSettings({ region: e.target.value })}
              className="w-full px-3 py-2.5 border border-macos-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-macos-blue focus:border-transparent bg-white shadow-sm transition-all"
            >
              {AWS_REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <Button onClick={discoverQueues} disabled={isDiscovering} className="w-full">
            {isDiscovering ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Discovering...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Discover Queues
              </>
            )}
          </Button>
        </div>
      </div>

      {favorites.length > 0 && (
        <div className="px-5 py-4 border-b border-macos-gray-200 bg-gradient-to-r from-macos-yellow/5 to-macos-orange/5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-macos-gray-700 uppercase tracking-wide flex items-center gap-2">
              <Star className="w-4 h-4 text-macos-yellow fill-macos-yellow" />
              Favorites
            </h3>
            <Badge variant="warning" className="text-xs">
              {favorites.length}
            </Badge>
          </div>
          <div className="space-y-2">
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
                className="group px-3 py-2.5 text-sm bg-white rounded-xl cursor-pointer hover:bg-gradient-to-r hover:from-macos-orange/10 hover:to-macos-yellow/10 hover:shadow-md flex items-center justify-between transition-all border border-macos-gray-200 hover:border-macos-orange/30"
              >
                <span className="truncate font-medium text-macos-gray-800 group-hover:text-macos-gray-900">{fav.name}</span>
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
                  className="transition-transform hover:scale-110"
                >
                  <Star className="w-4 h-4 text-macos-yellow fill-macos-yellow" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {queues.length > 0 && (
        <div className="px-5 py-4 flex-1 overflow-y-auto">
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-macos-gray-400" />
              <input
                type="text"
                placeholder="Search queues..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 border border-macos-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-macos-blue focus:border-transparent bg-white shadow-sm transition-all"
              />
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-macos-gray-500">
                {filteredQueues.length} of {queues.length} queues
              </span>
              {filteredQueues.length !== queues.length && (
                <Badge variant="secondary" className="text-xs">
                  Filtered
                </Badge>
              )}
            </div>
          </div>
          <div className="space-y-2">
            {filteredQueues.map((queue) => (
              <div
                key={queue.url}
                onClick={() => setSelectedQueue(queue)}
                className={`group px-3 py-2.5 text-sm rounded-xl cursor-pointer flex items-center justify-between transition-all border ${
                  selectedQueue?.url === queue.url
                    ? 'bg-gradient-to-r from-macos-blue/10 to-macos-indigo/10 border-macos-blue/30 shadow-md'
                    : 'bg-white hover:bg-macos-gray-50 hover:shadow-sm border-macos-gray-200'
                }`}
              >
                <span className={`truncate font-medium ${
                  selectedQueue?.url === queue.url
                    ? 'text-macos-blue'
                    : 'text-macos-gray-700 group-hover:text-macos-gray-900'
                }`}>
                  {queue.name}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(queue);
                  }}
                  className="transition-transform hover:scale-110"
                >
                  {favorites.some((f) => f.url === queue.url) ? (
                    <Star className="w-4 h-4 text-macos-yellow fill-macos-yellow" />
                  ) : (
                    <Star className="w-4 h-4 text-macos-gray-300 group-hover:text-macos-gray-400" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
