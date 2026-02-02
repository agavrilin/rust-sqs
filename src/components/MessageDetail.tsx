import React, { useState } from 'react';
import { SqsMessage } from '../types';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { X, Copy, FileJson, Tag, MessageSquare } from 'lucide-react';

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
        .replace(/"([^"]+)":/g, '<span class="text-macos-blue font-semibold">"$1"</span>:')
        .replace(/: "([^"]*)"/g, ': <span class="text-macos-green">"$1"</span>')
        .replace(/: (\d+)/g, ': <span class="text-macos-purple font-semibold">$1</span>')
        .replace(/: (true|false|null)/g, ': <span class="text-macos-orange font-semibold">$1</span>');

      return <pre className="text-xs font-mono bg-macos-gray-900 text-macos-gray-100 p-5 rounded-xl overflow-x-auto shadow-inner" dangerouslySetInnerHTML={{ __html: highlighted }} />;
    } catch {
      return <pre className="text-xs font-mono bg-macos-gray-900 text-macos-gray-100 p-5 rounded-xl overflow-x-auto shadow-inner">{jsonString}</pre>;
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(message.body);
  };

  return (
    <div className="w-[450px] bg-gradient-to-b from-white to-macos-gray-50 border-l border-macos-gray-300 flex flex-col h-screen shadow-2xl">
      <div className="p-5 border-b border-macos-gray-200 flex items-center justify-between bg-white/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-macos-purple to-macos-pink flex items-center justify-center">
            <MessageSquare className="w-4 h-4 text-white" />
          </div>
          <h3 className="font-bold text-macos-gray-900">Message Detail</h3>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex border-b border-macos-gray-200 bg-white">
        <button
          onClick={() => setActiveTab('body')}
          className={`flex-1 px-4 py-3 text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'body'
              ? 'border-b-2 border-macos-blue text-macos-blue bg-macos-blue/5'
              : 'text-macos-gray-600 hover:text-macos-gray-900 hover:bg-macos-gray-50'
          }`}
        >
          <FileJson className="w-4 h-4" />
          Body
        </button>
        <button
          onClick={() => setActiveTab('attributes')}
          className={`flex-1 px-4 py-3 text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'attributes'
              ? 'border-b-2 border-macos-green text-macos-green bg-macos-green/5'
              : 'text-macos-gray-600 hover:text-macos-gray-900 hover:bg-macos-gray-50'
          }`}
        >
          <Tag className="w-4 h-4" />
          Attributes
        </button>
        <button
          onClick={() => setActiveTab('msgAttributes')}
          className={`flex-1 px-4 py-3 text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'msgAttributes'
              ? 'border-b-2 border-macos-purple text-macos-purple bg-macos-purple/5'
              : 'text-macos-gray-600 hover:text-macos-gray-900 hover:bg-macos-gray-50'
          }`}
        >
          <Tag className="w-4 h-4" />
          Msg Attrs
        </button>
      </div>

      <div className="flex-1 overflow-auto p-5">
        {activeTab === 'body' && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button variant="secondary" size="sm" onClick={copyToClipboard}>
                <Copy className="w-4 h-4" />
                Copy to Clipboard
              </Button>
            </div>
            {isJSON(message.body) ? (
              <div className="rounded-xl overflow-hidden shadow-lg">
                {renderJSONWithSyntaxHighlight(message.body)}
              </div>
            ) : (
              <div className="text-sm whitespace-pre-wrap break-words bg-white p-4 rounded-xl border border-macos-gray-200 shadow-sm">
                {message.body}
              </div>
            )}
          </div>
        )}

        {activeTab === 'attributes' && (
          <div className="space-y-3">
            {Object.entries(message.attributes).map(([key, value]) => (
              <Card key={key} className="p-4 bg-gradient-to-br from-white to-macos-green/5 border-macos-green/20">
                <div className="flex items-center gap-2 mb-2">
                  <Tag className="w-4 h-4 text-macos-green" />
                  <div className="text-xs font-bold text-macos-gray-600 uppercase tracking-wider">{key}</div>
                </div>
                <div className="text-sm text-macos-gray-900 font-mono break-all bg-white/50 p-2 rounded">{value}</div>
              </Card>
            ))}
            {Object.keys(message.attributes).length === 0 && (
              <div className="text-center py-12">
                <Tag className="w-12 h-12 mx-auto text-macos-gray-300 mb-3" />
                <p className="text-sm text-macos-gray-500 font-medium">No attributes</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'msgAttributes' && (
          <div className="space-y-3">
            {Object.entries(message.message_attributes).map(([key, value]) => (
              <Card key={key} className="p-4 bg-gradient-to-br from-white to-macos-purple/5 border-macos-purple/20">
                <div className="flex items-center gap-2 mb-2">
                  <Tag className="w-4 h-4 text-macos-purple" />
                  <div className="text-xs font-bold text-macos-gray-600 uppercase tracking-wider">{key}</div>
                </div>
                <div className="text-sm text-macos-gray-900 font-mono break-all bg-white/50 p-2 rounded">{value}</div>
              </Card>
            ))}
            {Object.keys(message.message_attributes).length === 0 && (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 mx-auto text-macos-gray-300 mb-3" />
                <p className="text-sm text-macos-gray-500 font-medium">No message attributes</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
