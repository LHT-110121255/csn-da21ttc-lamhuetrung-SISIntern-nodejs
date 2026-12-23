import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import OlMap from 'ol/Map';
import View from 'ol/View';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import CircleGeom from 'ol/geom/Circle';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import HeatmapLayer from 'ol/layer/Heatmap';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import VectorSource from 'ol/source/Vector';
import Cluster from 'ol/source/Cluster';
import { fromLonLat, toLonLat } from 'ol/proj';
import type { MapBrowserEvent } from 'ol';
import { unByKey } from 'ol/Observable';
import 'ol/ol.css';

import {
  BadgeCheck,
  Briefcase,
  Building2,
  Crosshair,
  ExternalLink,
  Flame,
  Globe,
  Layers,
  MapPin,
  Navigation,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';

import { api, getErrorMessage } from '../../lib/api';
import { cn, formatCurrency } from '../../lib/utils';
import {
  centerPointStyle,
  getClusterStyle,
  radiusCircleStyle,
  tvuMarkerStyle,
} from './mapStyles';
import {
  BasemapType,
  haversineKm,
  LatLng,
  MapCompany,
  MapPosition,
  normalizeMapCompanies,
  PROVINCES,
  RADIUS_OPTIONS,
  RadiusOption,
  TVU_COORDS,
} from './types';

const WORK_MODE_LABEL: Record<string, string> = {
  ONSITE: 'Tại văn phòng',
  HYBRID: 'Linh hoạt',
  REMOTE: 'Từ xa',
};

export const CompanyMapPage: React.FC = () => {
  const navigate = useNavigate();

  // Filter & UI state
  const [search, setSearch] = useState('');
  const [province, setProvince] = useState<string>('ALL');
  const [skill, setSkill] = useState<string>('');
  const [openSlotsOnly, setOpenSlotsOnly] = useState<boolean>(false);
  const [radiusKm, setRadiusKm] = useState<RadiusOption>(0);
  const [centerPoint, setCenterPoint] = useState<LatLng>(TVU_COORDS);
  const [pickCenterMode, setPickCenterMode] = useState<boolean>(false);
  const [basemap, setBasemap] = useState<BasemapType>('maptiler-streets');
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [applyingPositionId, setApplyingPositionId] = useState<string | null>(null);

  // Refs for OpenLayers instances (strictly non-reactive)
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<OlMap | null>(null);
  const maptilerLayerRef = useRef<TileLayer<XYZ> | null>(null);
  const osmLayerRef = useRef<TileLayer<OSM> | null>(null);
  const cartoLightLayerRef = useRef<TileLayer<XYZ> | null>(null);
  const cartoVoyagerLayerRef = useRef<TileLayer<XYZ> | null>(null);
  const companySourceRef = useRef<VectorSource | null>(null);
  const clusterSourceRef = useRef<Cluster | null>(null);
  const clusterLayerRef = useRef<VectorLayer<Cluster> | null>(null);
  const heatmapSourceRef = useRef<VectorSource | null>(null);
  const heatmapLayerRef = useRef<HeatmapLayer | null>(null);
  const radiusSourceRef = useRef<VectorSource | null>(null);
  const staticSourceRef = useRef<VectorSource | null>(null);

  // Refs for latest state inside OL event handlers (avoids re-binding map listeners)
  const pickCenterModeRef = useRef<boolean>(pickCenterMode);
  pickCenterModeRef.current = pickCenterMode;
  const selectedCompanyIdRef = useRef<string | null>(selectedCompanyId);
  selectedCompanyIdRef.current = selectedCompanyId;

  // Fetch map companies from backend
  const {
    data: companies = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<MapCompany[]>({
    queryKey: ['companies-map'],
    queryFn: async () => {
      const res = await api.get('/companies/map');
      return normalizeMapCompanies(res.data);
    },
    staleTime: 60_000,
  });

  // Quick apply mutation
  const quickApplyMutation = useMutation({
    mutationFn: async (position: MapPosition) => {
      setApplyingPositionId(position.id);
      const res = await api.post('/applications', {
        positionId: position.id,
        coverLetter: `Ứng tuyển nhanh qua Bản đồ GIS cho vị trí ${position.title}.`,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Đã gửi hồ sơ ứng tuyển thành công!');
      setApplyingPositionId(null);
      refetch();
    },
    onError: (err) => {
      const msg = getErrorMessage(err, 'Không thể ứng tuyển nhanh');
      toast.error(msg);
      setApplyingPositionId(null);
    },
  });

  // Collect top available skills from loaded companies
  const availableSkills = useMemo(() => {
    const counts = new Map<string, number>();
    companies.forEach((c) => {
      c.skills.forEach((s) => {
        counts.set(s, (counts.get(s) ?? 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([name]) => name);
  }, [companies]);

  // Compute distance from current center & apply attribute + spatial filters
  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    const skillQ = skill.trim().toLowerCase();

    return companies
      .map((c) => ({
        ...c,
        distanceKm: haversineKm(
          centerPoint.lat,
          centerPoint.lng,
          c.latitude,
          c.longitude
        ),
      }))
      .filter((c) => {
        if (province !== 'ALL' && c.province !== province) return false;
        if (openSlotsOnly && c.openSlots <= 0) return false;
        if (radiusKm > 0 && (c.distanceKm ?? Infinity) > radiusKm) return false;
        if (skillQ) {
          const hasSkill = c.skills.some((s) => s.toLowerCase().includes(skillQ));
          if (!hasSkill) return false;
        }
        if (q) {
          const matchName = c.name.toLowerCase().includes(q);
          const matchAddr = c.address.toLowerCase().includes(q);
          const matchPos = c.positions.some((p) =>
            p.title.toLowerCase().includes(q)
          );
          if (!matchName && !matchAddr && !matchPos) return false;
        }
        return true;
      })
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }, [companies, centerPoint, province, openSlotsOnly, radiusKm, skill, search]);

  const selectedCompany = useMemo(
    () => filteredCompanies.find((c) => c.id === selectedCompanyId) ?? null,
    [filteredCompanies, selectedCompanyId]
  );

  // Initialize OpenLayers Map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const mapTilerKey =
      (import.meta.env.VITE_MAPTILER_KEY as string | undefined) ||
      'odL8F5mMYH7APbT24t4Q';
    const maptilerLayer = new TileLayer({
      source: new XYZ({
        url: `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${mapTilerKey}`,
        attributions: '&copy; MapTiler &copy; OpenStreetMap contributors',
        tileSize: 512,
      }),
      visible: basemap === 'maptiler-streets',
    });

    const osmLayer = new TileLayer({
      source: new OSM(),
      visible: basemap === 'osm',
    });

    const cartoLightLayer = new TileLayer({
      source: new XYZ({
        url: 'https://{a-d}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        attributions: '&copy; OpenStreetMap &copy; CARTO',
      }),
      visible: basemap === 'carto-light',
    });

    const cartoVoyagerLayer = new TileLayer({
      source: new XYZ({
        url: 'https://{a-d}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
        attributions: '&copy; OpenStreetMap &copy; CARTO',
      }),
      visible: basemap === 'carto-voyager',
    });

    const radiusSource = new VectorSource();
    const radiusLayer = new VectorLayer({
      source: radiusSource,
      zIndex: 5,
    });

    const heatmapSource = new VectorSource();
    const heatmapLayer = new HeatmapLayer({
      source: heatmapSource,
      blur: 22,
      radius: 16,
      weight: (feature) => {
        const w = Number(feature.get('weight') ?? 0.4);
        return Math.max(0.15, Math.min(1, w));
      },
      visible: false,
      zIndex: 10,
    });

    const companySource = new VectorSource();
    const clusterSource = new Cluster({
      distance: 42,
      minDistance: 20,
      source: companySource,
    });

    const clusterLayer = new VectorLayer({
      source: clusterSource,
      style: (feature) => getClusterStyle(feature, selectedCompanyIdRef.current),
      zIndex: 20,
    });

    // Static TVU University Marker
    const tvuFeature = new Feature({
      geometry: new Point(fromLonLat([TVU_COORDS.lng, TVU_COORDS.lat])),
      isTvu: true,
    });
    tvuFeature.setStyle(tvuMarkerStyle);

    const staticSource = new VectorSource({
      features: [tvuFeature],
    });
    const staticLayer = new VectorLayer({
      source: staticSource,
      zIndex: 15,
    });

    const map = new OlMap({
      target: container,
      layers: [
        maptilerLayer,
        osmLayer,
        cartoLightLayer,
        cartoVoyagerLayer,
        radiusLayer,
        heatmapLayer,
        staticLayer,
        clusterLayer,
      ],
      view: new View({
        center: fromLonLat([TVU_COORDS.lng, TVU_COORDS.lat]),
        zoom: 9,
        minZoom: 6,
        maxZoom: 18,
      }),
    });

    // Pointer cursor on hover
    const handlePointerMove = (
      evt: MapBrowserEvent<PointerEvent | KeyboardEvent | WheelEvent>
    ) => {
      if (evt.dragging) return;
      const targetEl = map.getTargetElement();
      if (!targetEl) return;
      if (pickCenterModeRef.current) {
        targetEl.style.cursor = 'crosshair';
        return;
      }
      const hit = map.hasFeatureAtPixel(evt.pixel, {
        layerFilter: (l) => l === clusterLayer,
      });
      targetEl.style.cursor = hit ? 'pointer' : '';
    };

    // Click handler: pick radius center OR select company / zoom cluster
    const handleSingleClick = (
      evt: MapBrowserEvent<PointerEvent | KeyboardEvent | WheelEvent>
    ) => {
      if (pickCenterModeRef.current) {
        const [lng, lat] = toLonLat(evt.coordinate);
        setCenterPoint({
          lat: Number(lat.toFixed(5)),
          lng: Number(lng.toFixed(5)),
          label: `Điểm chọn (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
        });
        setPickCenterMode(false);
        setRadiusKm((prev) => (prev === 0 ? 20 : prev));
        toast.info('Đã cập nhật tâm lọc bán kính trên bản đồ');
        return;
      }

      const feature = map.forEachFeatureAtPixel(
        evt.pixel,
        (f) => f,
        { layerFilter: (l) => l === clusterLayer }
      );

      if (!feature) {
        setSelectedCompanyId(null);
        return;
      }

      const clustered = feature.get('features') as Feature[] | undefined;
      if (clustered && clustered.length > 1) {
        const geom = feature.getGeometry();
        if (geom instanceof Point) {
          const view = map.getView();
          const nextZoom = Math.min((view.getZoom() ?? 10) + 2, 16);
          view.animate({
            center: geom.getCoordinates(),
            zoom: nextZoom,
            duration: 350,
          });
        }
      } else if (clustered && clustered.length === 1) {
        const companyId = String(clustered[0].get('companyId') ?? '');
        if (companyId) {
          setSelectedCompanyId(companyId);
        }
      }
    };

    const pointerKey = map.on('pointermove', handlePointerMove);
    const clickKey = map.on('singleclick', handleSingleClick);

    maptilerLayerRef.current = maptilerLayer;
    osmLayerRef.current = osmLayer;
    cartoLightLayerRef.current = cartoLightLayer;
    cartoVoyagerLayerRef.current = cartoVoyagerLayer;
    companySourceRef.current = companySource;
    clusterSourceRef.current = clusterSource;
    clusterLayerRef.current = clusterLayer;
    heatmapSourceRef.current = heatmapSource;
    heatmapLayerRef.current = heatmapLayer;
    radiusSourceRef.current = radiusSource;
    staticSourceRef.current = staticSource;
    mapRef.current = map;

    return () => {
      unByKey([pointerKey, clickKey]);
      map.setTarget(undefined);
      mapRef.current = null;
      maptilerLayerRef.current = null;
      osmLayerRef.current = null;
      cartoLightLayerRef.current = null;
      cartoVoyagerLayerRef.current = null;
      companySourceRef.current = null;
      clusterSourceRef.current = null;
      clusterLayerRef.current = null;
      heatmapSourceRef.current = null;
      heatmapLayerRef.current = null;
      radiusSourceRef.current = null;
      staticSourceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync basemap visibility
  useEffect(() => {
    maptilerLayerRef.current?.setVisible(basemap === 'maptiler-streets');
    osmLayerRef.current?.setVisible(basemap === 'osm');
    cartoLightLayerRef.current?.setVisible(basemap === 'carto-light');
    cartoVoyagerLayerRef.current?.setVisible(basemap === 'carto-voyager');
  }, [basemap]);

  // Sync heatmap visibility
  useEffect(() => {
    heatmapLayerRef.current?.setVisible(showHeatmap);
  }, [showHeatmap]);

  // Sync company markers & heatmap features (reusing VectorSource)
  useEffect(() => {
    const companySource = companySourceRef.current;
    const heatmapSource = heatmapSourceRef.current;
    if (!companySource || !heatmapSource) return;

    companySource.clear();
    heatmapSource.clear();

    const maxStudents = Math.max(
      1,
      ...filteredCompanies.map((c) => c.studentCount || 1)
    );

    const companyFeatures: Feature<Point>[] = [];
    const heatFeatures: Feature<Point>[] = [];

    filteredCompanies.forEach((c) => {
      const coord = fromLonLat([c.longitude, c.latitude]);

      const marker = new Feature({
        geometry: new Point(coord),
        companyId: c.id,
        openSlots: c.openSlots,
        name: c.name,
      });
      companyFeatures.push(marker);

      const heat = new Feature({
        geometry: new Point(coord),
        weight: Math.max(0.2, (c.studentCount || 1) / maxStudents),
      });
      heatFeatures.push(heat);
    });

    companySource.addFeatures(companyFeatures);
    heatmapSource.addFeatures(heatFeatures);
  }, [filteredCompanies]);

  // Re-style cluster layer when selectedCompanyId changes
  useEffect(() => {
    clusterLayerRef.current?.changed();
  }, [selectedCompanyId]);

  // Sync spatial radius circle overlay
  useEffect(() => {
    const radiusSource = radiusSourceRef.current;
    if (!radiusSource) return;
    radiusSource.clear();

    if (radiusKm > 0) {
      const centerMercator = fromLonLat([centerPoint.lng, centerPoint.lat]);
      // Adjust Mercator projection scale factor for latitude
      const latRad = (centerPoint.lat * Math.PI) / 180;
      const projectedRadius = (radiusKm * 1000) / Math.cos(latRad);

      const circleFeature = new Feature({
        geometry: new CircleGeom(centerMercator, projectedRadius),
      });
      circleFeature.setStyle(radiusCircleStyle);

      const centerFeature = new Feature({
        geometry: new Point(centerMercator),
      });
      centerFeature.setStyle(centerPointStyle);

      radiusSource.addFeatures([circleFeature, centerFeature]);
    }
  }, [radiusKm, centerPoint]);

  const flyToCompany = useCallback((company: MapCompany) => {
    setSelectedCompanyId(company.id);
    const map = mapRef.current;
    if (!map) return;
    map.getView().animate({
      center: fromLonLat([company.longitude, company.latitude]),
      zoom: 14,
      duration: 450,
    });
  }, []);

  const resetToTvu = useCallback(() => {
    setCenterPoint(TVU_COORDS);
    setPickCenterMode(false);
    mapRef.current?.getView().animate({
      center: fromLonLat([TVU_COORDS.lng, TVU_COORDS.lat]),
      zoom: 9,
      duration: 450,
    });
  }, []);

  const resetFilters = useCallback(() => {
    setSearch('');
    setProvince('ALL');
    setSkill('');
    setOpenSlotsOnly(false);
    setRadiusKm(0);
    setCenterPoint(TVU_COORDS);
    setPickCenterMode(false);
    setSelectedCompanyId(null);
  }, []);

  const totalOpenSlots = useMemo(
    () => filteredCompanies.reduce((acc, c) => acc + c.openSlots, 0),
    [filteredCompanies]
  );

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] min-h-[600px] bg-[#F8FAFC] rounded-xl border border-[#DBEAFE] overflow-hidden shadow-sm">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-[#DBEAFE]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1E40AF] text-white flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-[#1E3A8A] leading-tight">
              Bản đồ GIS Doanh nghiệp Thực tập
            </h1>
            <p className="text-xs text-slate-500">
              Hiển thị{' '}
              <span className="font-mono font-semibold text-[#1E40AF] tabular-nums">
                {filteredCompanies.length}
              </span>{' '}
              doanh nghiệp &bull;{' '}
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                {totalOpenSlots}
              </span>{' '}
              chỉ tiêu còn trống
            </p>
          </div>
        </div>

        {/* Map Layer & Tool Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Basemap Switcher */}
          <div className="inline-flex items-center rounded-lg border border-[#DBEAFE] bg-[#F8FAFC] p-0.5 text-xs">
            <Layers className="w-3.5 h-3.5 text-slate-400 mx-1.5" />
            {(
              [
                { id: 'maptiler-streets', label: 'MapTiler' },
                { id: 'carto-voyager', label: 'Voyager' },
                { id: 'carto-light', label: 'Sáng' },
                { id: 'osm', label: 'OSM' },
              ] as Array<{ id: BasemapType; label: string }>
            ).map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => setBasemap(bm.id)}
                className={cn(
                  'px-2 py-1 rounded-md font-medium transition-colors cursor-pointer',
                  basemap === bm.id
                    ? 'bg-[#1E40AF] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1E3A8A]'
                )}
              >
                {bm.label}
              </button>
            ))}
          </div>

          {/* Heatmap Toggle */}
          <button
            type="button"
            onClick={() => setShowHeatmap((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
              showHeatmap
                ? 'bg-[#D97706] text-white border-[#D97706]'
                : 'bg-white text-slate-700 border-[#DBEAFE] hover:bg-[#E9EEF6]'
            )}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Heatmap SV</span>
          </button>

          {/* Pick Center Mode */}
          <button
            type="button"
            onClick={() => setPickCenterMode((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
              pickCenterMode
                ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
                : 'bg-white text-slate-700 border-[#DBEAFE] hover:bg-[#E9EEF6]'
            )}
            title="Nhấp vào bản đồ để đặt tâm lọc bán kính"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{pickCenterMode ? 'Đang chọn tâm...' : 'Chọn tâm'}</span>
          </button>

          {/* Reset to TVU */}
          <button
            type="button"
            onClick={resetToTvu}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#DBEAFE] bg-white text-slate-700 hover:bg-[#E9EEF6] transition-colors cursor-pointer"
            title="Quay về Đại học Trà Vinh"
          >
            <Navigation className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>TVU</span>
          </button>

          {/* Toggle Sidebar */}
          <button
            type="button"
            onClick={() => setShowSidebar((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#DBEAFE] bg-white text-slate-700 hover:bg-[#E9EEF6] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Bộ lọc</span>
          </button>
        </div>
      </div>

      {/* Main Split Area: Filter Sidebar + Map Canvas + Detail Drawer */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Mobile Sidebar Backdrop */}
        {showSidebar && (
          <div
            className="fixed inset-0 z-20 bg-slate-900/35 backdrop-blur-[1px] lg:hidden"
            onClick={() => setShowSidebar(false)}
          />
        )}

        {/* Left Filter & Company List Sidebar */}
        {showSidebar && (
          <aside className="absolute inset-y-0 left-0 z-30 w-[85vw] max-w-80 lg:static lg:w-80 shrink-0 bg-white border-r border-[#DBEAFE] flex flex-col min-h-0 shadow-xl lg:shadow-none">
            {/* Filters */}
            <div className="p-3 border-b border-[#DBEAFE] space-y-2.5 bg-[#F8FAFC]/60">
              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm doanh nghiệp, vị trí..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#DBEAFE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/30 focus:border-[#3B82F6]"
                />
              </div>

              {/* Province + Radius */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Tỉnh / Thành phố
                  </label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-[#DBEAFE] rounded-lg focus:outline-none focus:border-[#3B82F6]"
                  >
                    <option value="ALL">Tất cả</option>
                    {PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Bán kính ({centerPoint.label ? 'từ tâm' : 'TVU'})
                  </label>
                  <select
                    value={radiusKm}
                    onChange={(e) =>
                      setRadiusKm(Number(e.target.value) as RadiusOption)
                    }
                    className="w-full px-2 py-1.5 text-xs bg-white border border-[#DBEAFE] rounded-lg focus:outline-none focus:border-[#3B82F6]"
                  >
                    {RADIUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Skill Filter */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Kỹ năng yêu cầu
                </label>
                <input
                  type="text"
                  value={skill}
                  onChange={(e) => setSkill(e.target.value)}
                  placeholder="VD: React, Node.js, Java, Python..."
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#DBEAFE] rounded-lg focus:outline-none focus:border-[#3B82F6]"
                />
                {availableSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {availableSkills.slice(0, 6).map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => setSkill(skill === sk ? '' : sk)}
                        className={cn(
                          'px-1.5 py-0.5 rounded text-[10px] font-medium border transition-colors cursor-pointer',
                          skill.toLowerCase() === sk.toLowerCase()
                            ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                            : 'bg-white text-slate-600 border-[#DBEAFE] hover:bg-[#E9EEF6]'
                        )}
                      >
                        {sk}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Open Slots Only + Reset */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={openSlotsOnly}
                    onChange={(e) => setOpenSlotsOnly(e.target.checked)}
                    className="rounded border-slate-300 text-[#1E40AF] focus:ring-[#3B82F6]"
                  />
                  <span>Chỉ hiện còn chỉ tiêu</span>
                </label>

                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#1E40AF] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Đặt lại</span>
                </button>
              </div>
            </div>

            {/* Company List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {isLoading ? (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 rounded-lg bg-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : isError ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-xs text-[#DC2626]">
                    Không thể tải dữ liệu bản đồ doanh nghiệp.
                  </p>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Thử lại</span>
                  </button>
                </div>
              ) : filteredCompanies.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Không có doanh nghiệp nào khớp bộ lọc hiện tại.
                </div>
              ) : (
                filteredCompanies.map((company) => {
                  const isSelected = company.id === selectedCompanyId;
                  return (
                    <button
                      key={company.id}
                      type="button"
                      onClick={() => flyToCompany(company)}
                      className={cn(
                        'w-full text-left p-3 transition-colors cursor-pointer hover:bg-[#F8FAFC]',
                        isSelected && 'bg-[#E9EEF6]/80 border-l-2 border-l-[#1E40AF]'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-semibold text-[#1E3A8A] truncate">
                              {company.name}
                            </span>
                            {company.isVerified && (
                              <BadgeCheck className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {company.province}
                            {company.district ? ` • ${company.district}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] font-medium text-slate-600 tabular-nums">
                          {company.distanceKm != null
                            ? `${company.distanceKm} km`
                            : ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mt-2 text-[11px]">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-medium',
                            company.openSlots > 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          )}
                        >
                          <Briefcase className="w-3 h-3" />
                          <span className="font-mono tabular-nums">
                            {company.openSlots}
                          </span>{' '}
                          chỗ trống
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Users className="w-3 h-3" />
                          <span className="font-mono tabular-nums">
                            {company.studentCount}
                          </span>{' '}
                          SV
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* OpenLayers Map Canvas */}
        <div className="relative flex-1 min-w-0 h-full">
          <div ref={mapContainerRef} className="w-full h-full" />

          {/* Pick Center Helper Banner */}
          {pickCenterMode && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-[#1E3A8A] text-white text-xs px-3.5 py-2 rounded-full shadow-md flex items-center gap-2">
              <Crosshair className="w-3.5 h-3.5 animate-pulse" />
              <span>Nhấp vào bất kỳ vị trí nào trên bản đồ để đặt tâm bán kính</span>
              <button
                type="button"
                onClick={() => setPickCenterMode(false)}
                className="ml-1 hover:text-amber-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Map Legend */}
          <div className="absolute bottom-3 left-3 z-10 bg-white/95 backdrop-blur-xs border border-[#DBEAFE] rounded-lg px-3 py-2 shadow-sm text-[11px] text-slate-600 space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] inline-block" />
              <span>Đại học Trà Vinh (TVU)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
              <span>Doanh nghiệp còn chỉ tiêu</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1E40AF] inline-block" />
              <span>Cụm doanh nghiệp (Cluster)</span>
            </div>
          </div>

          {/* Interactive Company Detail Drawer */}
          {selectedCompany && (
            <div className="absolute top-3 right-3 bottom-3 w-88 max-w-[calc(100%-1.5rem)] z-20 bg-white rounded-xl border border-[#DBEAFE] shadow-lg flex flex-col overflow-hidden">
              {/* Drawer Header */}
              <div className="p-3.5 border-b border-[#DBEAFE] bg-[#F8FAFC] flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#1E40AF] shrink-0" />
                    <h2 className="text-sm font-semibold text-[#1E3A8A] leading-snug truncate">
                      {selectedCompany.name}
                    </h2>
                    {selectedCompany.isVerified && (
                      <BadgeCheck className="w-4 h-4 text-[#3B82F6] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                    <span>{selectedCompany.address}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCompanyId(null)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
                {/* Quick Metrics */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#DBEAFE] text-center">
                    <div className="text-[10px] text-slate-500">Khoảng cách</div>
                    <div className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums mt-0.5">
                      {selectedCompany.distanceKm != null
                        ? `${selectedCompany.distanceKm} km`
                        : '—'}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200 text-center">
                    <div className="text-[10px] text-emerald-700">Còn trống</div>
                    <div className="font-mono text-xs font-semibold text-emerald-800 tabular-nums mt-0.5">
                      {selectedCompany.openSlots}/{selectedCompany.totalQuota}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#DBEAFE] text-center">
                    <div className="text-[10px] text-slate-500">Sinh viên</div>
                    <div className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums mt-0.5">
                      {selectedCompany.studentCount}
                    </div>
                  </div>
                </div>

                {selectedCompany.description && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedCompany.description}
                  </p>
                )}

                {selectedCompany.website && (
                  <a
                    href={selectedCompany.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#1E40AF] hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span className="truncate">{selectedCompany.website}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}

                {/* Open Positions */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#1E3A8A] uppercase tracking-wider">
                    Vị trí thực tập ({selectedCompany.positions.length})
                  </h3>

                  {selectedCompany.positions.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      Chưa có vị trí đang mở tuyển.
                    </p>
                  ) : (
                    selectedCompany.positions.map((pos) => {
                      const remaining = Math.max(0, pos.quota - pos.filledCount);
                      const isApplying = applyingPositionId === pos.id;
                      return (
                        <div
                          key={pos.id}
                          className="p-2.5 rounded-lg border border-[#DBEAFE] bg-[#F8FAFC]/50 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-800">
                              {pos.title}
                            </span>
                            <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-[#E9EEF6] text-[#1E3A8A] font-medium">
                              {WORK_MODE_LABEL[pos.workMode] ?? pos.workMode}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-600">
                            <span>
                              Hỗ trợ:{' '}
                              <strong className="font-mono text-slate-800">
                                {formatCurrency(pos.allowance)}
                              </strong>
                            </span>
                            <span className="font-mono tabular-nums">
                              Còn {remaining}/{pos.quota}
                            </span>
                          </div>

                          {pos.requiredSkills.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {pos.requiredSkills.map((sk) => (
                                <span
                                  key={sk}
                                  className="px-1.5 py-0.5 text-[10px] rounded bg-white border border-[#DBEAFE] text-slate-600"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={remaining <= 0 || isApplying}
                              onClick={() => quickApplyMutation.mutate(pos)}
                              className={cn(
                                'flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                                remaining > 0
                                  ? 'bg-[#1E40AF] text-white hover:bg-[#1E3A8A]'
                                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                              )}
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>
                                {isApplying
                                  ? 'Đang gửi...'
                                  : remaining > 0
                                    ? 'Ứng tuyển nhanh'
                                    : 'Đã đủ chỉ tiêu'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate('/positions')}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#DBEAFE] bg-white text-[#1E3A8A] hover:bg-[#E9EEF6] cursor-pointer"
                            >
                              Chi tiết
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompanyMapPage;
