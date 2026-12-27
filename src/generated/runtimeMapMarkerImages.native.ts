import { useEffect, useMemo, useState } from 'react';

import { createExpoBundledMediaResolver } from '@ankhorage/expo-runtime/bundled-media';
import { loadExpoRuntimeNativeMapMarkerImageAsync } from '@ankhorage/expo-runtime/native-map-markers';

import runtimeManifest from '../ankh.manifest';

import { bundledMediaRegistry } from './runtimeBundledMedia';

const resolveBundledMedia = createExpoBundledMediaResolver(bundledMediaRegistry);

/** Resolve every manifest-authored Map marker image source through Runtime's existing media registry. */
function collectMarkerImageSources(): readonly (number | string)[] {
  return Array.from(
    new Set(
      collectMapNodes(Object.values(runtimeManifest.screens ?? {}).map(({ root }) => root)).flatMap(
        (node) => {
          const props = isRecord(node.props) ? node.props : undefined;
          return Array.isArray(props?.markers)
            ? props.markers.flatMap((marker) =>
                isRecord(marker) && isRecord(marker.appearance)
                  ? [marker.appearance.imageUri, marker.appearance.selectedImageUri].flatMap(
                      resolveMarkerImageSource,
                    )
                  : [],
              )
            : [];
        },
      ),
    ),
  );
}

/** Traverse every serializable Map node without inspecting unrelated manifest values as UI nodes. */
function collectMapNodes(nodes: readonly unknown[]): readonly Record<string, unknown>[] {
  return nodes.flatMap((node) => {
    if (!isRecord(node)) return [];
    const repeat = isRecord(node.repeat) ? node.repeat : undefined;
    return [
      ...(node.type === 'Map' ? [node] : []),
      ...collectMapNodes(Array.isArray(node.children) ? node.children : []),
      ...collectMapNodes(
        isRecord(node.slots)
          ? Object.values(node.slots).flatMap((slot) => (Array.isArray(slot) ? slot : []))
          : [],
      ),
      ...collectMapNodes(Array.isArray(repeat?.empty) ? repeat.empty : []),
    ];
  });
}

/** Resolve one serializable media reference to the published Runtime payload supplied to Map props. */
function resolveMarkerImageSource(value: unknown): readonly (number | string)[] {
  if (!isRecord(value) || typeof value.mediaId !== 'string') return [];
  const asset = runtimeManifest.media?.assets?.[value.mediaId];
  if (asset === undefined || asset.kind !== 'image') return [];
  if (asset.source.kind === 'url') return [asset.source.url];
  const source = resolveBundledMedia({ asset });
  return source === null ? [] : [source];
}

/** Narrow one unknown value to the serializable record shapes used by an AppManifest. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Load normal and selected marker artwork at the native dimensions required by the Maps contract. */
export function useGeneratedRuntimeMapMarkerImages() {
  const sources = useMemo(collectMarkerImageSources, []);
  const [markerImages, setMarkerImages] = useState<
    Record<string, Awaited<ReturnType<typeof loadExpoRuntimeNativeMapMarkerImageAsync>>>
  >({});

  useEffect(() => {
    let active = true;
    void Promise.all(
      sources.map(async (source) => {
        try {
          return [String(source), await loadExpoRuntimeNativeMapMarkerImageAsync(source)] as const;
        } catch {
          return null;
        }
      }),
    ).then((entries) => {
      if (!active) return;
      setMarkerImages(
        Object.fromEntries(
          entries.filter(
            (
              entry,
            ): entry is readonly [
              string,
              Awaited<ReturnType<typeof loadExpoRuntimeNativeMapMarkerImageAsync>>,
            ] => entry !== null,
          ),
        ),
      );
    });
    return () => {
      active = false;
    };
  }, [sources]);

  return markerImages;
}
