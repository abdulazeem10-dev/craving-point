import { createElement } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

import type { MenuItem } from '../data/menu';
import { PlateArt } from './PlateArt';

/** Real photo when the menu item has one, otherwise the drawn plate for its category. */
export function FoodImage({ item, width }: { item: MenuItem; width: number }) {
  const height = (width * 120) / 160;
  if (item.image) {
    const uri = typeof item.image === 'object' && item.image !== null && 'uri' in item.image
      ? item.image.uri
      : undefined;

    return (
      <View style={[styles.photo, { width, height }]}>
        {Platform.OS === 'web' && typeof uri === 'string' ? (
          createElement('img', {
            src: uri,
            alt: '',
            loading: 'lazy',
            decoding: 'async',
            style: webImageStyle,
          })
        ) : (
          <Image
            source={item.image}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            resizeMethod={Platform.OS === 'android' ? 'resize' : undefined}
            fadeDuration={0}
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
