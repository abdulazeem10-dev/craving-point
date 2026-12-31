import { createElement, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

import type { MenuItem } from '../data/menu';
import { foodImageUri } from '../utils/foodImage';
import { PlateArt } from './PlateArt';

const generatedPhotos: Record<string, number> = {
  'shawarma-llb-chicken-loaded': require('../../assets/dish-images/llb-chicken-shawarma-loaded.jpg'),
  'momo-chicken-cheese-pasta': require('../../assets/dish-images/chicken-cheese-white-pasta-sauce-momo.jpg'),
  'shawarma-chicken-cheese-tandoori-bowl': require('../../assets/dish-images/chicken-cheese-tandoori-bowl.jpg'),
  'shawarma-chicken-kurkure-bowl': require('../../assets/dish-images/chicken-kurkure-shawarma-bowl.jpg'),
};

function isOriginalCatalogPhoto(uri: string, id: string) {
  try {
    const url = new URL(uri);
    return url.protocol === 'https:' && url.hostname === 'cravingpoint.in' &&
      url.pathname === `/images/menu-generated/${id}-1152.webp`;
  } catch { return false; }
}

/** Real photo when the menu item has one, otherwise the drawn plate for its category. */
export function FoodImage({ item, width, height: requestedHeight }: { item: MenuItem; width: number; height?: number }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const height = requestedHeight ?? (width * 120) / 160;
  const uri = typeof item.image === 'object' && item.image !== null && 'uri' in item.image ? item.image.uri : undefined;
  // The generated copies are available offline until the Cloudinary URL is synced.
  const local = generatedPhotos[item.id];
  const useLocal = local && (!item.image || (uri && isOriginalCatalogPhoto(uri, item.id)) ||
    (uri && failedUri === uri && uri.includes('generated-v1-' + item.id)));
  if (useLocal) return <View style={[styles.photo, { width, height }]}>
    <Image source={local} style={StyleSheet.absoluteFill} resizeMode="cover" fadeDuration={0} />
  </View>;
  if (uri && failedUri === uri) return <PlateArt category={item.category} width={width} />;
  if (item.image) {
    const displayUri = typeof uri === 'string' ? foodImageUri(uri, width) : undefined;
    return (
      <View style={[styles.photo, { width, height }]}>
        {Platform.OS === 'web' && typeof uri === 'string' ? (
          createElement('img', {
            src: displayUri,
            alt: '',
            loading: 'lazy',
            decoding: 'async',
            onError: () => setFailedUri(uri),
            style: webImageStyle,
          })
        ) : (
          <Image
            source={displayUri ? { uri: displayUri, cache: 'force-cache' } : item.image}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            resizeMethod={Platform.OS === 'android' ? 'resize' : undefined}
            fadeDuration={0}
            onError={() => { if (uri) setFailedUri(uri); }}
            accessibilityIgnoresInvertColors
          />
        )}
      </View>
    );
  }
  return <PlateArt category={item.category} width={width} />;
}

const styles = StyleSheet.create({
  photo: {
    position: 'relative',
    borderRadius: 10,
    overflow: 'hidden',
  },
});

const webImageStyle = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover' as const,
};
