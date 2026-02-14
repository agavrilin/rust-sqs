import React, { createContext, useContext, useState, ReactNode } from 'react';
import {
  AppSettings,
  QueueInfo,
  QueueStats,
  SqsMessage,
  FavoriteQueue,
  MessageFilters,
  ErrorEntry,
} from '../types';

interface AppContextType {
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => void;

  selectedQueue: QueueInfo | null;
  setSelectedQueue: (queue: QueueInfo | null) => void;

  queueStats: QueueStats | null;
  setQueueStats: (stats: QueueStats | null) => void;

  messages: SqsMessage[];
  setMessages: (messages: SqsMessage[] | ((prev: SqsMessage[]) => SqsMessage[])) => void;

  favorites: FavoriteQueue[];
  setFavorites: (favorites: FavoriteQueue[]) => void;

  filters: MessageFilters;
  setFilters: (filters: MessageFilters) => void;

  errors: ErrorEntry[];
  addError: (error: ErrorEntry) => void;
  clearErrors: () => void;

  loading: boolean;
  setLoading: (loading: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>({
    profile: 'default',
    region: 'us-west-2',
    batchSize: 10,
    pollingEnabled: false,
    pollingInterval: 15,
    visibilityTimeout: 30,
  });

  const [selectedQueue, setSelectedQueue] = useState<QueueInfo | null>(null);
  const [queueStats, setQueueStats] = useState<QueueStats | null>(null);
  const [messages, setMessages] = useState<SqsMessage[]>([]);
  const [favorites, setFavorites] = useState<FavoriteQueue[]>([]);
  const [filters, setFilters] = useState<MessageFilters>({
    textSearch: '',
    attributeFilters: {},
    jsonPath: '',
  });
  const [errors, setErrors] = useState<ErrorEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const addError = (error: ErrorEntry) => {
    setErrors((prev) => [...prev, error]);
  };

  const clearErrors = () => {
    setErrors([]);
  };

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        selectedQueue,
        setSelectedQueue,
        queueStats,
        setQueueStats,
        messages,
        setMessages,
        favorites,
        setFavorites,
        filters,
        setFilters,
        errors,
        addError,
        clearErrors,
        loading,
        setLoading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
};
