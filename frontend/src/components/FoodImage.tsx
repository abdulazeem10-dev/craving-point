import { Image, StyleSheet, View } from 'react-native';

import type { MenuItem } from '../data/menu';
import { PlateArt } from './PlateArt';

/** Real photo when the menu item has one, otherwise the drawn plate for its category. */
export function FoodImage({ item, width }: { item: MenuItem; width: number }) {
  const height = (width * 120) / 160;
  if (item.image) {
    return (
      <View style={[styles.photo, { width, height }]}>
        <Image source={item.image} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
      </View>
    );
  }
  return <PlateArt category={item.category} width={width} />;
}

const styles = StyleSheet.create({
  photo: {
    borderRadius: 10,
    overflow: 'hidden',
  },
});
