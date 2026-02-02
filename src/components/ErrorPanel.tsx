import React from 'react';
import { format } from 'date-fns';
import { useAppContext } from '../contexts/AppContext';
import { Button, Badge, Alert, Space, Typography } from 'antd';
import { CloseOutlined, WarningOutlined, BulbOutlined } from '@ant-design/icons';

const { Text } = Typography;

export const ErrorPanel: React.FC = () => {
  const { errors, clearErrors } = useAppContext();

  if (errors.length === 0) return null;

  return (
    <div style={{ borderTop: '1px solid rgba(239, 68, 68, 0.2)', background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.05) 0%, rgba(236, 72, 153, 0.05) 100%)' }}>
      <div style={{ padding: '20px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(239, 68, 68, 0.2)', background: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(4px)' }}>
        <Space>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #ef4444 0%, #ec4899 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)'
          }}>
            <WarningOutlined style={{ fontSize: 16, color: 'white' }} />
          </div>
          <Text strong style={{ fontSize: 16 }}>Errors</Text>
          <Badge count={errors.length} style={{ backgroundColor: '#ef4444' }} />
        </Space>
        <Button
          icon={<CloseOutlined />}
          onClick={clearErrors}
        >
          Clear All
        </Button>
      </div>
      <div style={{ maxHeight: 256, overflowY: 'auto', padding: '24px 32px' }}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          {errors.map((error, index) => (
            <Alert
              key={index}
              message={
                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text strong type="danger">{error.operation}</Text>
                    <Badge count={format(error.timestamp, 'HH:mm:ss')} style={{ backgroundColor: '#d1d5db', color: '#374151' }} />
                  </div>
                  <Text>{error.message}</Text>
                  {error.awsError && (
                    <Text code style={{ fontSize: 11, display: 'block', background: '#1f2937', color: '#f3f4f6', padding: 8, borderRadius: 4 }}>
                      {error.awsError}
                    </Text>
                  )}
                  {error.suggestion && (
                    <Alert
                      message={error.suggestion}
                      type="warning"
                      icon={<BulbOutlined />}
                      style={{ marginTop: 8 }}
                      showIcon
                    />
                  )}
                </Space>
              }
              type="error"
              showIcon
            />
          ))}
        </Space>
      </div>
    </div>
  );
};
