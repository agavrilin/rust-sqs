import React from 'react';
import { format } from 'date-fns';
import { useAppContext } from '../contexts/AppContext';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { AlertCircle, X, Lightbulb } from 'lucide-react';

export const ErrorPanel: React.FC = () => {
  const { errors, clearErrors } = useAppContext();

  if (errors.length === 0) return null;

  return (
    <div className="border-t border-macos-red/20 bg-gradient-to-r from-macos-red/5 to-macos-pink/5">
      <div className="p-4 flex items-center justify-between border-b border-macos-red/20 bg-white/50 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-macos-red to-macos-pink flex items-center justify-center shadow-lg">
            <AlertCircle className="w-4 h-4 text-white" />
          </div>
          <h3 className="font-bold text-macos-gray-900">Errors</h3>
          <Badge variant="destructive" className="ml-2">
            {errors.length}
          </Badge>
        </div>
        <Button variant="outline" size="sm" onClick={clearErrors}>
          <X className="w-4 h-4" />
          Clear All
        </Button>
      </div>
      <div className="max-h-64 overflow-y-auto p-4 space-y-3">
        {errors.map((error, index) => (
          <div key={index} className="bg-white p-4 rounded-xl border border-macos-red/20 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <AlertCircle className="w-5 h-5 text-macos-red" />
              </div>
              <div className="flex-1 space-y-2">
                <div>
                  <div className="text-sm font-bold text-macos-red">
                    {error.operation}
                  </div>
                  <div className="text-sm text-macos-gray-700 mt-1">{error.message}</div>
                </div>
                {error.awsError && (
                  <div className="text-xs font-mono bg-macos-gray-900 text-macos-gray-100 p-2 rounded">
                    {error.awsError}
                  </div>
                )}
                {error.suggestion && (
                  <div className="flex items-start gap-2 bg-macos-yellow/10 border border-macos-yellow/30 p-2 rounded-lg">
                    <Lightbulb className="w-4 h-4 text-macos-orange mt-0.5" />
                    <div className="text-xs text-macos-gray-700 font-medium">
                      {error.suggestion}
                    </div>
                  </div>
                )}
              </div>
              <Badge variant="outline" className="text-xs">
                {format(error.timestamp, 'HH:mm:ss')}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
