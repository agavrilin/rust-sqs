import React from 'react';
import { format } from 'date-fns';
import { useAppContext } from '../contexts/AppContext';

export const ErrorPanel: React.FC = () => {
  const { errors, clearErrors } = useAppContext();

  if (errors.length === 0) return null;

  return (
    <div className="border-t bg-red-50">
      <div className="p-3 flex items-center justify-between border-b bg-red-100">
        <h3 className="font-semibold text-red-800">Errors</h3>
        <button
          onClick={clearErrors}
          className="px-3 py-1 text-sm bg-red-200 rounded hover:bg-red-300"
        >
          Clear
        </button>
      </div>
      <div className="max-h-48 overflow-y-auto">
        {errors.map((error, index) => (
          <div key={index} className="p-3 border-b last:border-b-0">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="text-sm font-medium text-red-800">
                  {error.operation}
                </div>
                <div className="text-sm text-red-700 mt-1">{error.message}</div>
                {error.awsError && (
                  <div className="text-xs text-red-600 mt-1 font-mono">
                    AWS Error: {error.awsError}
                  </div>
                )}
                {error.suggestion && (
                  <div className="text-xs text-red-600 mt-1 italic">
                    Suggestion: {error.suggestion}
                  </div>
                )}
              </div>
              <div className="text-xs text-gray-500 ml-3">
                {format(error.timestamp, 'HH:mm:ss')}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
