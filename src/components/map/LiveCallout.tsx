'use client';

import React from 'react';

export type CalloutIconType = 'running' | 'idling' | 'parked' | 'offline';

export function LiveCalloutCard({
  color,
  title,
  subPrefix,
  subStatus,
  subStatusColor = '#16a34a',
  iconType = 'running',
}: {
  color: string;
  title: string;
  subPrefix?: string;
  subStatus?: string;
  subStatusColor?: string;
  iconType?: CalloutIconType;
}) {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 8px 4px 5px',
        background: '#ffffff',
        borderRadius: 8,
        boxShadow: '0 2px 10px rgba(0,0,0,0.25)',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 16,
          height: 16,
          borderRadius: 5,
          background: color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: 9,
          fontWeight: 800,
          flexShrink: 0,
        }}
      >
        {iconType === 'running' ? '▲' : iconType === 'idling' ? '❚❚' : iconType === 'parked' ? 'P' : '×'}
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: '#0f172a', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {title}
        </span>
        <span style={{ fontSize: 9, fontWeight: 600, color: '#64748b' }}>
          {subPrefix}
          {subStatus && (
            <span style={{ color: subStatusColor }}>
              {subPrefix ? ' · ' : ''}
              {subStatus}
            </span>
          )}
        </span>
      </span>
      <span
        style={{
          position: 'absolute',
          left: '50%',
          top: '100%',
          width: 2,
          height: 10,
          marginLeft: -1,
          background: color,
        }}
      />
    </div>
  );
}
