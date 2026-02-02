import React from 'react';
import { SqsMessage } from '../types';
import { Button, Card, Tabs, Typography, Empty, Space } from 'antd';
import { CloseOutlined, CopyOutlined, FileTextOutlined, TagOutlined, MessageOutlined } from '@ant-design/icons';

const { Text, Paragraph } = Typography;

export const MessageDetail: React.FC<{
  message: SqsMessage | null;
  onClose: () => void;
}> = ({ message, onClose }) => {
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

  const tabItems = [
    {
      key: 'body',
      label: (
        <span>
          <FileTextOutlined /> Body
        </span>
      ),
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              icon={<CopyOutlined />}
              onClick={copyToClipboard}
            >
              Copy
            </Button>
          </div>
          {isJSON(message.body) ? (
            <div className="rounded-xl overflow-hidden shadow-lg">
              {renderJSONWithSyntaxHighlight(message.body)}
            </div>
          ) : (
            <Card>
              <Paragraph style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0 }}>
                {message.body}
              </Paragraph>
            </Card>
          )}
        </Space>
      ),
    },
    {
      key: 'attributes',
      label: (
        <span>
          <TagOutlined /> Attributes
        </span>
      ),
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          {Object.entries(message.attributes).map(([key, value]) => (
            <Card key={key} size="small">
              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <Text type="secondary" strong style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>
                  <TagOutlined /> {key}
                </Text>
                <Text code style={{ wordBreak: 'break-all' }}>{value}</Text>
              </Space>
            </Card>
          ))}
          {Object.keys(message.attributes).length === 0 && (
            <Empty
              image={<TagOutlined style={{ fontSize: 48, color: '#d1d5db' }} />}
              description="No attributes"
            />
          )}
        </Space>
      ),
    },
    {
      key: 'msgAttributes',
      label: (
        <span>
          <MessageOutlined /> Msg Attrs
        </span>
      ),
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          {Object.entries(message.message_attributes).map(([key, value]) => (
            <Card key={key} size="small">
              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <Text type="secondary" strong style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>
                  <MessageOutlined /> {key}
                </Text>
                <Text code style={{ wordBreak: 'break-all' }}>{value}</Text>
              </Space>
            </Card>
          ))}
          {Object.keys(message.message_attributes).length === 0 && (
            <Empty
              image={<MessageOutlined style={{ fontSize: 48, color: '#d1d5db' }} />}
              description="No message attributes"
            />
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="w-[450px] bg-gradient-to-b from-white to-macos-gray-50 border-l border-macos-gray-300 flex flex-col h-screen shadow-2xl">
      <div className="border-b border-macos-gray-200 flex items-center justify-between bg-white/80 backdrop-blur-sm" style={{ padding: '24px' }}>
        <Space>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <MessageOutlined style={{ fontSize: 16, color: 'white' }} />
          </div>
          <Text strong style={{ fontSize: 16 }}>Message Detail</Text>
        </Space>
        <Button
          type="text"
          icon={<CloseOutlined />}
          onClick={onClose}
        />
      </div>

      <Tabs
        defaultActiveKey="body"
        items={tabItems}
        style={{ flex: 1, padding: '0 24px 24px 24px', overflow: 'auto' }}
      />
    </div>
  );
};
