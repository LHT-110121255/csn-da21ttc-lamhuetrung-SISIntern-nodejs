import type { FeatureLike } from 'ol/Feature';
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style';

/**
 * Cached OpenLayers Style instances.
 * Never recreate Style objects per feature on every render frame.
 */
const clusterStyleCache = new Map<string, Style>();

export function getClusterStyle(
  feature: FeatureLike,
  selectedCompanyId: string | null
): Style {
  const clustered = feature.get('features') as FeatureLike[] | undefined;
  const size = clustered ? clustered.length : 1;

  if (size === 1) {
    const single = clustered ? clustered[0] : feature;
    const companyId = String(single.get('companyId') ?? '');
    const openSlots = Number(single.get('openSlots') ?? 0);
    const isSelected = selectedCompanyId !== null && companyId === selectedCompanyId;
    const cacheKey = `single:${isSelected ? 'sel' : 'norm'}:${openSlots > 0 ? 'open' : 'full'}`;

    let style = clusterStyleCache.get(cacheKey);
    if (!style) {
      const fillColor = isSelected
        ? '#1E40AF' // Primary Royal Blue
        : openSlots > 0
          ? '#059669' // Emerald (open slots)
          : '#64748b'; // Slate (full)

      style = new Style({
        image: new CircleStyle({
          radius: isSelected ? 12 : 9,
          fill: new Fill({ color: fillColor }),
          stroke: new Stroke({
            color: isSelected ? '#DBEAFE' : '#ffffff',
            width: isSelected ? 3.5 : 2.5,
          }),
        }),
      });
      clusterStyleCache.set(cacheKey, style);
    }
    return style;
  }

  const containsSelected =
    selectedCompanyId !== null &&
    Boolean(clustered?.some((f) => String(f.get('companyId')) === selectedCompanyId));

  const tier = size >= 15 ? 'lg' : size >= 5 ? 'md' : 'sm';
  const cacheKey = `cluster:${size}:${tier}:${containsSelected ? 'sel' : 'norm'}`;

  let style = clusterStyleCache.get(cacheKey);
  if (!style) {
    const radius = tier === 'lg' ? 22 : tier === 'md' ? 18 : 15;
    const fillColor = containsSelected
      ? '#D97706' // Accent Amber
      : tier === 'lg'
        ? '#1E3A8A' // Deep Navy
        : tier === 'md'
          ? '#1E40AF' // Primary Royal Blue
          : '#3B82F6'; // Secondary Sky Blue

    style = new Style({
      image: new CircleStyle({
        radius,
        fill: new Fill({ color: fillColor }),
        stroke: new Stroke({ color: '#ffffff', width: 2.5 }),
      }),
      text: new Text({
        text: String(size),
        font: '600 12px Inter, system-ui, sans-serif',
        fill: new Fill({ color: '#ffffff' }),
      }),
    });
    clusterStyleCache.set(cacheKey, style);
  }

  return style;
}

export const tvuMarkerStyle = new Style({
  image: new CircleStyle({
    radius: 10,
    fill: new Fill({ color: '#dc2626' }), // red-600
    stroke: new Stroke({ color: '#ffffff', width: 3 }),
  }),
  text: new Text({
    text: 'TVU',
    offsetY: -18,
    font: '700 11px Inter, system-ui, sans-serif',
    fill: new Fill({ color: '#991b1b' }),
    stroke: new Stroke({ color: '#ffffff', width: 3 }),
  }),
});

export const radiusCircleStyle = new Style({
  fill: new Fill({ color: 'rgba(30, 64, 175, 0.08)' }),
  stroke: new Stroke({
    color: '#1E40AF',
    width: 2,
    lineDash: [6, 6],
  }),
});

export const centerPointStyle = new Style({
  image: new CircleStyle({
    radius: 6,
    fill: new Fill({ color: '#1E40AF' }),
    stroke: new Stroke({ color: '#ffffff', width: 2 }),
  }),
});
