import React, { useState } from 'react';
import { SqsMessage } from '../types';

export const MessageDetail: React.FC<{
  message: SqsMessage | null;
  onClose: () => void;
}> = ({ message, onClose }) => {
  const [activeTab, setActiveTab] = useState<'body' | 'attributes' | 'msgAttributes'>('body');

  if (!message) return null;

  const isJSON = (str: string): boolean => {
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  };

  const formatJSON = (str: string): string => {
    try {
      return JSON.stringify(JSON.parse(str), null, 2);
    } catch {
      return str;
    }
  };

  const renderJSONWithSyntaxHighlight = (jsonString: string) => {
    try {
      const formatted = formatJSON(jsonString);
      // Simple syntax highlighting by replacing patterns
      const highlighted = formatted
        .replace(/"([^"]+)":/g, '<span class="text-blue-600">"$1"</span>:')
        .replace(/: "([^"]*)"/g, ': <span class="text-green-600">"$1"</span>')
        .replace(/: (\d+)/g, ': <span class="text-purple-600">$1</span>')
        .replace(/: (true|false|null)/g, ': <span class="text-orange-600">$1</span>');

      return <pre className="text-xs font-mono bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto" dangerouslySetInnerHTML={{ __html: highlighted }} />;
    } catch {
      return <pre className="text-xs font-mono bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto">{jsonString}</pre>;
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(message.body);
  };

  return (
    <div className="w-96 bg-white border-l border-gray-300 flex flex-col h-screen">
      <div className="p-4 border-b flex items-center justify-between">
        <h3 className="font-semibold">Message Detail</h3>
        <button
          onClick={onClose}
          className="px-2 py-1 text-gray-500 hover:text-gray-700"
        >
          ✕
        </button>
      </div>

      <div className="flex border-b">
        <button
          onClick={() => setActiveTab('body')}
          className={`flex-1 px-4 py-2 text-sm ${
            activeTab === 'body'
              ? 'border-b-2 border-blue-500 font-medium'
              : 'text-gray-600'
          }`}
        >
          Body
        </button>
        <button
          onClick={() => setActiveTab('attributes')}
          className={`flex-1 px-4 py-2 text-sm ${
            activeTab === 'attributes'
              ? 'border-b-2 border-blue-500 font-medium'
              : 'text-gray-600'
          }`}
        >
          Attributes
        </button>
        <button
          onClick={() => setActiveTab('msgAttributes')}
          className={`flex-1 px-4 py-2 text-sm ${
            activeTab === 'msgAttributes'
              ? 'border-b-2 border-blue-500 font-medium'
              : 'text-gray-600'
          }`}
        >
          Msg Attributes
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'body' && (
          <div>
            <div className="mb-2 flex justify-end">
              <button
                onClick={copyToClipboard}
                className="px-3 py-1 text-sm bg-gray-200 rounded hover:bg-gray-300"
              >
                Copy
              </button>
            </div>
            {isJSON(message.body) ? (
              renderJSONWithSyntaxHighlight(message.body)
            ) : (
              <div className="text-sm whitespace-pre-wrap break-words bg-gray-50 p-3 rounded">
                {message.body}
              </div>
            )}
          </div>
        )}

        {activeTab === 'attributes' && (
          <div className="space-y-2">
            {Object.entries(message.attributes).map(([key, value]) => (
              <div key={key} className="bg-gray-50 p-3 rounded border border-gray-200">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{key}</div>
                <div className="text-sm text-gray-800 font-mono break-all">{value}</div>
              </div>
            ))}
            {Object.keys(message.attributes).length === 0 && (
              <div className="text-sm text-gray-500 text-center py-8">No attributes</div>
            )}
          </div>
        )}

        {activeTab === 'msgAttributes' && (
          <div className="space-y-2">
            {Object.entries(message.message_attributes).map(([key, value]) => (
              <div key={key} className="bg-gray-50 p-3 rounded border border-gray-200">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{key}</div>
                <div className="text-sm text-gray-800 font-mono break-all">{value}</div>
              </div>
            ))}
            {Object.keys(message.message_attributes).length === 0 && (
              <div className="text-sm text-gray-500 text-center py-8">No message attributes</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
