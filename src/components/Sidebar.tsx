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
    <div className="w-80 bg-gradient-to-b from-violet-50 via-fuchsia-50 to-pink-50 border-r border-white/50 flex flex-col h-screen backdrop-blur-xl shadow-xl">
      <div className="p-5 space-y-4 bg-white/90 backdrop-blur-xl border-b border-white/50 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 flex items-center justify-center shadow-2xl">
              <Cloud className="w-7 h-7 text-white" />
            </div>
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 blur-lg opacity-50"></div>
          </div>
          <div>
            <h2 className="text-lg font-bold bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent">SQS Viewer</h2>
            <p className="text-xs text-macos-gray-500 font-medium">Amazon Web Services</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text mb-1.5">AWS Profile</label>
            <select
              value={settings.profile}
              onChange={(e) => updateSettings({ profile: e.target.value })}
              className="w-full px-3 py-2.5 border-2 border-indigo-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white shadow-lg transition-all font-medium"
            >
              {profiles.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-transparent bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text mb-1.5">AWS Region</label>
            <select
              value={settings.region}
              onChange={(e) => updateSettings({ region: e.target.value })}
              className="w-full px-3 py-2.5 border-2 border-blue-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-lg transition-all font-medium"
            >
              {AWS_REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <Button
            onClick={discoverQueues}
            disabled={isDiscovering}
            className="w-full bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 hover:from-violet-600 hover:via-purple-600 hover:to-fuchsia-600 text-white border-0 shadow-2xl hover:shadow-3xl transition-all font-bold text-base py-6"
          >
            {isDiscovering ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Discovering...
              </>
            ) : (
              <>
                <Search className="w-5 h-5" />
                Discover Queues
              </>
            )}
          </Button>
        </div>
      </div>

      {favorites.length > 0 && (
        <div className="px-5 py-4 border-b border-white/50 bg-gradient-to-r from-amber-100/80 via-yellow-100/80 to-orange-100/80 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-transparent bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text uppercase tracking-wide flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-400 drop-shadow-lg" />
              Favorites
            </h3>
            <Badge className="text-xs bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg font-bold">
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
                className="group px-4 py-3 text-sm bg-white rounded-2xl cursor-pointer hover:bg-gradient-to-r hover:from-amber-50 hover:to-orange-50 hover:shadow-xl flex items-center justify-between transition-all border-2 border-amber-200 hover:border-amber-400 shadow-md"
              >
                <span className="truncate font-bold text-macos-gray-800 group-hover:text-orange-600">{fav.name}</span>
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
                  className="transition-transform hover:scale-125 hover:rotate-12"
                >
                  <Star className="w-5 h-5 text-amber-500 fill-amber-400 drop-shadow-lg" />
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
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-violet-400" />
              <input
                type="text"
                placeholder="Search queues..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border-2 border-violet-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent bg-white shadow-lg transition-all font-medium placeholder:text-violet-300"
              />
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs font-semibold text-macos-gray-600">
                <span className="text-transparent bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text font-bold">{filteredQueues.length}</span> of {queues.length} queues
              </span>
              {filteredQueues.length !== queues.length && (
                <Badge className="text-xs bg-gradient-to-r from-pink-400 to-rose-500 text-white shadow-md">
                  Filtered
                </Badge>
              )}
            </div>
          </div>
          <div className="space-y-2">
            {filteredQueues.map((queue, index) => {
              const gradients = [
                'from-blue-400 to-cyan-600',
                'from-violet-400 to-purple-600',
                'from-emerald-400 to-teal-600',
                'from-pink-400 to-rose-600',
                'from-amber-400 to-orange-600',
                'from-indigo-400 to-blue-600',
              ];
              const gradient = gradients[index % gradients.length];
              const isSelected = selectedQueue?.url === queue.url;

              return (
                <div
                  key={queue.url}
                  onClick={() => setSelectedQueue(queue)}
                  className={`group px-4 py-3 text-sm rounded-2xl cursor-pointer flex items-center justify-between transition-all border-2 ${
                    isSelected
                      ? `bg-gradient-to-r ${gradient} border-transparent shadow-xl text-white`
                      : 'bg-white hover:bg-gradient-to-r hover:from-violet-50 hover:to-purple-50 hover:shadow-lg border-macos-gray-200'
                  }`}
                >
                  <span className={`truncate font-bold ${
                    isSelected
                      ? 'text-white'
                      : 'text-macos-gray-800 group-hover:text-violet-700'
                  }`}>
                    {queue.name}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(queue);
                    }}
                    className="transition-transform hover:scale-125 hover:rotate-12"
                  >
                    {favorites.some((f) => f.url === queue.url) ? (
                      <Star className="w-5 h-5 text-amber-400 fill-amber-300 drop-shadow-lg" />
                    ) : (
                      <Star className={`w-5 h-5 ${isSelected ? 'text-white/60' : 'text-macos-gray-300'} group-hover:text-amber-300`} />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
