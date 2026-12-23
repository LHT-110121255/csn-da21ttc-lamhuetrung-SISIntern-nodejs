import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { cn } from '../../lib/utils';

export interface EChartBoxProps {
  option: EChartsOption;
  loading?: boolean;
  height?: number | string;
  className?: string;
}

/**
 * Reusable ECharts wrapper with strict lifecycle hygiene:
 * - Initializes ECharts instance once and reuses it across option updates.
 * - Handles container resizing via ResizeObserver (cleaned up on unmount).
 * - Disposes chart instance cleanly on unmount and never calls setOption on a disposed instance.
 */
export const EChartBox: React.FC<EChartBoxProps> = ({
  option,
  loading = false,
  height = 300,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  // Initialize ECharts instance once + bind ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const existing = echarts.getInstanceByDom(el);
    const chart = existing ?? echarts.init(el, undefined, { renderer: 'canvas' });
    chartRef.current = chart;

    const resizeObserver = new ResizeObserver(() => {
      if (chartRef.current && !chartRef.current.isDisposed()) {
        chartRef.current.resize();
      }
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      if (chartRef.current && !chartRef.current.isDisposed()) {
        chartRef.current.dispose();
      }
      chartRef.current = null;
    };
  }, []);

  // Update option safely on existing non-disposed instance
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.isDisposed()) return;
    chart.setOption(option, { notMerge: true, lazyUpdate: true });
  }, [option]);

  // Toggle built-in loading overlay safely
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.isDisposed()) return;
    if (loading) {
      chart.showLoading('default', {
        text: 'Đang tải...',
        color: '#1E40AF',
        textColor: '#1E3A8A',
        maskColor: 'rgba(248, 250, 252, 0.75)',
      });
    } else {
      chart.hideLoading();
    }
  }, [loading]);

  return (
    <div
      ref={containerRef}
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
      className={cn('w-full', className)}
    />
  );
};

export default EChartBox;
