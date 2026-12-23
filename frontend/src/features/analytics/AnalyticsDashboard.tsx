import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { EChartsOption } from 'echarts';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  FileText,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';

import { api } from '../../lib/api';
import { EChartBox } from './EChartBox';
import {
  AnalyticsOverviewData,
  normalizeAnalyticsOverview,
} from './types';

const CHART_PALETTE = [
  '#1E40AF', // Primary Royal Blue
  '#3B82F6', // Secondary Sky Blue
  '#059669', // Emerald
  '#D97706', // Accent Amber
  '#6366F1', // Indigo
  '#0EA5E9', // Cyan
  '#DC2626', // Destructive Red
  '#64748B', // Slate
];

export const AnalyticsDashboard: React.FC = () => {
  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery<AnalyticsOverviewData>({
    queryKey: ['analytics-overview'],
    queryFn: async () => {
      const res = await api.get('/analytics/overview');
      return normalizeAnalyticsOverview(res.data);
    },
    staleTime: 60_000,
  });

  const summary = data?.summary;

  // 1. Placement Status Donut Chart
  const statusDonutOption = useMemo<EChartsOption>(() => {
    const items = data?.statusDistribution ?? [];
    return {
      color: CHART_PALETTE,
      tooltip: {
        trigger: 'item',
        formatter: '{b}: <strong>{c}</strong> ({d}%)',
      },
      legend: {
        bottom: 0,
        type: 'scroll',
        textStyle: { color: '#475569', fontSize: 12 },
      },
      series: [
        {
          name: 'Trạng thái thực tập',
          type: 'pie',
          radius: ['48%', '74%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 13,
              fontWeight: 600,
              color: '#1E3A8A',
            },
          },
          data: items.map((item) => ({
            name: item.label,
            value: item.count,
          })),
        },
      ],
    };
  }, [data?.statusDistribution]);

  // 2. Students & Companies by Province Bar Chart
  const provinceBarOption = useMemo<EChartsOption>(() => {
    const items = data?.byProvince ?? [];
    return {
      color: ['#1E40AF', '#D97706'],
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        bottom: 0,
        textStyle: { color: '#475569', fontSize: 12 },
      },
      grid: {
        top: 20,
        right: 16,
        bottom: 42,
        left: 42,
      },
      xAxis: {
        type: 'category',
        data: items.map((i) => i.province),
        axisLine: { lineStyle: { color: '#CBD5E1' } },
        axisLabel: { color: '#475569', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
        axisLabel: { color: '#64748B', fontSize: 11 },
      },
      series: [
        {
          name: 'Sinh viên',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: items.map((i) => i.students),
        },
        {
          name: 'Doanh nghiệp',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: items.map((i) => i.companies),
        },
      ],
    };
  }, [data?.byProvince]);

  // 3. Top Required Skills Horizontal Bar Chart
  const skillsBarOption = useMemo<EChartsOption>(() => {
    const items = [...(data?.bySkill ?? [])].reverse();
    return {
      color: ['#3B82F6'],
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      grid: {
        top: 12,
        right: 24,
        bottom: 24,
        left: 96,
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
        axisLabel: { color: '#64748B', fontSize: 11 },
      },
      yAxis: {
        type: 'category',
        data: items.map((i) => i.skill),
        axisLine: { lineStyle: { color: '#CBD5E1' } },
        axisLabel: { color: '#334155', fontSize: 11, fontWeight: 500 },
      },
      series: [
        {
          name: 'Số vị trí yêu cầu',
          type: 'bar',
          barMaxWidth: 18,
          itemStyle: {
            borderRadius: [0, 4, 4, 0],
            color: '#1E40AF',
          },
          label: {
            show: true,
            position: 'right',
            color: '#1E3A8A',
            fontSize: 11,
          },
          data: items.map((i) => i.count),
        },
      ],
    };
  }, [data?.bySkill]);

  // 4. Weekly Report Submission Trend Line Chart
  const weeklyTrendOption = useMemo<EChartsOption>(() => {
    const items = data?.weeklyProgress ?? [];
    return {
      color: ['#1E40AF', '#059669'],
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        bottom: 0,
        textStyle: { color: '#475569', fontSize: 12 },
      },
      grid: {
        top: 20,
        right: 20,
        bottom: 42,
        left: 42,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: items.map((i) => i.label),
        axisLine: { lineStyle: { color: '#CBD5E1' } },
        axisLabel: { color: '#475569', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
        axisLabel: { color: '#64748B', fontSize: 11 },
      },
      series: [
        {
          name: 'Đã nộp',
          type: 'line',
          smooth: true,
          symbolSize: 7,
          areaStyle: {
            color: 'rgba(30, 64, 175, 0.12)',
          },
          lineStyle: { width: 2.5 },
          data: items.map((i) => i.submitted),
        },
        {
          name: 'Đã duyệt',
          type: 'line',
          smooth: true,
          symbolSize: 7,
          areaStyle: {
            color: 'rgba(5, 150, 105, 0.10)',
          },
          lineStyle: { width: 2.5 },
          data: items.map((i) => i.reviewed),
        },
      ],
    };
  }, [data?.weeklyProgress]);

  const kpiCards = [
    {
      label: 'Tổng sinh viên',
      value: summary ? summary.totalStudents.toLocaleString('vi-VN') : '—',
      subtext: summary
        ? `${summary.placedStudents} SV đã có nơi thực tập`
        : 'Đang đồng bộ...',
      icon: Users,
      iconBg: 'bg-[#E9EEF6] text-[#1E40AF]',
    },
    {
      label: 'Tỷ lệ có nơi thực tập',
      value: summary ? `${summary.placementRate.toFixed(1)}%` : '—',
      subtext: 'Tính trên tổng số sinh viên',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Doanh nghiệp hoạt động',
      value: summary ? summary.activeCompanies.toLocaleString('vi-VN') : '—',
      subtext: summary
        ? `${summary.openSlots} chỉ tiêu còn trống`
        : 'Đang đồng bộ...',
      icon: Building2,
      iconBg: 'bg-amber-50 text-[#D97706]',
    },
    {
      label: 'Báo cáo tuần đã nộp',
      value: summary
        ? summary.weeklyReportsSubmitted.toLocaleString('vi-VN')
        : '—',
      subtext:
        summary?.averageFinalScore != null
          ? `Điểm TB: ${summary.averageFinalScore.toFixed(2)}/10`
          : 'Theo dõi tiến độ hàng tuần',
      icon: FileText,
      iconBg: 'bg-sky-50 text-[#3B82F6]',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#1E40AF] text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#1E3A8A] leading-tight">
              Bảng điều khiển Thống kê Thực tập
            </h1>
            <p className="text-xs text-slate-500">
              Tổng quan tiến độ phân bố sinh viên, doanh nghiệp và báo cáo tuần
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#DBEAFE] bg-white text-[#1E3A8A] hover:bg-[#E9EEF6] transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {/* Error Banner */}
      {isError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
          <p className="text-xs text-[#DC2626] font-medium">
            Không thể tải dữ liệu thống kê từ máy chủ. Vui lòng thử lại.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#DC2626] text-white hover:bg-red-700 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-xl border border-[#DBEAFE] p-4 shadow-xs flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#1E3A8A] tabular-nums">
                  {isLoading ? (
                    <span className="inline-block w-16 h-7 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    card.value
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 truncate">
                  {card.subtext}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Placement Status Donut */}
        <section className="bg-white rounded-xl border border-[#DBEAFE] p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold text-[#1E3A8A]">
                Trạng thái Hồ sơ Thực tập
              </h2>
              <p className="text-xs text-slate-500">
                Phân bổ tỷ lệ theo từng giai đoạn duyệt hồ sơ
              </p>
            </div>
          </div>
          <EChartBox option={statusDonutOption} loading={isLoading} height={290} />
        </section>

        {/* 2. Students & Companies by Province */}
        <section className="bg-white rounded-xl border border-[#DBEAFE] p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold text-[#1E3A8A]">
                Phân bố theo Tỉnh / Thành phố
              </h2>
              <p className="text-xs text-slate-500">
                So sánh số lượng sinh viên và doanh nghiệp đối tác
              </p>
            </div>
          </div>
          <EChartBox option={provinceBarOption} loading={isLoading} height={290} />
        </section>

        {/* 3. Top Required Skills */}
        <section className="bg-white rounded-xl border border-[#DBEAFE] p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold text-[#1E3A8A]">
                Top Kỹ năng được Doanh nghiệp Yêu cầu
              </h2>
              <p className="text-xs text-slate-500">
                Nhu cầu công nghệ phổ biến nhất từ các vị trí thực tập
              </p>
            </div>
          </div>
          <EChartBox option={skillsBarOption} loading={isLoading} height={300} />
        </section>

        {/* 4. Weekly Report Submission Trend */}
        <section className="bg-white rounded-xl border border-[#DBEAFE] p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold text-[#1E3A8A] flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#1E40AF]" />
                <span>Tiến độ Nộp Báo cáo Tuần</span>
              </h2>
              <p className="text-xs text-slate-500">
                Xu hướng nộp và duyệt báo cáo hàng tuần của sinh viên
              </p>
            </div>
          </div>
          <EChartBox option={weeklyTrendOption} loading={isLoading} height={300} />
        </section>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
