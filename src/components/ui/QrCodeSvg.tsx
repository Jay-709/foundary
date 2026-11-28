'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeSvg({ value, size = 120 }: { value: string; size?: number }) {
  const [svg, setSvg] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toString(value || 'foundary', { type: 'svg', margin: 1, width: size })
      .then((out) => {
        if (active) setSvg(out);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!svg) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg bg-muted animate-pulse flex items-center justify-center text-[10px] text-muted-foreground"
      >
        QR
      </div>
    );
  }
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-lg bg-white p-1.5 border border-border shrink-0 [&>svg]:w-full [&>svg]:h-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
