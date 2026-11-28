'use client';

import L from 'leaflet';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LeafletContext, createLeafletContext } from '@react-leaflet/core';
import type { LeafletContextInterface } from '@react-leaflet/core';
import 'leaflet/dist/leaflet.css';

/**
 * Ported directly from Pulse's StrictMode-safe <MapCanvas> wrapper.
 */
export type MapCanvasProps = L.MapOptions & {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  center?: [number, number];
  zoom?: number;
};

export default function MapCanvas({
  children,
  className,
  style,
  id,
  center,
  zoom,
  ...options
}: MapCanvasProps) {
  const [context, setContext] = useState<LeafletContextInterface | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const initialViewRef = useRef({ center, zoom });

  const attachNode = useCallback((node: HTMLDivElement | null) => {
    if (!node || mapRef.current) return;
    const map = new L.Map(node, optionsRef.current);
    const v = initialViewRef.current;
    if (v.center != null && v.zoom != null) {
      map.setView(v.center, v.zoom);
    }
    mapRef.current = map;
    setContext(createLeafletContext(map));
  }, []);

  const pendingTeardown = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (pendingTeardown.current !== null) {
      clearTimeout(pendingTeardown.current);
      pendingTeardown.current = null;
    }
  });

  useEffect(() => {
    return () => {
      const map = mapRef.current;
      if (!map) return;
      pendingTeardown.current = setTimeout(() => {
        pendingTeardown.current = null;
        if (mapRef.current !== map) return;
        mapRef.current = null;
        map.remove();
      }, 0);
    };
  }, []);

  return (
    <div id={id} className={className} style={style} ref={attachNode}>
      {context ? <LeafletContext value={context}>{children}</LeafletContext> : null}
    </div>
  );
}
