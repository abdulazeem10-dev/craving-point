import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { pickedImageSource } from './photoSource';

/** Wide enough for the biggest picture in the app, small enough to load fast on a phone. */
const WIDTH = 900;

/**
 * Lets the user choose a photo and makes it small. Returns it as a data address, which the next save swaps for a link
 * to the uploaded photo. Null when they cancel.
 */
export const pickPhoto = () => pick(WIDTH, [4, 3], SaveFormat.JPEG);

/** The same for a small square logo. PNG, so a see-through background stays. */
export const pickLogo = () => pick(256, [1, 1], SaveFormat.PNG);

async function pick(maxWidth: number, aspect: [number, number], format: SaveFormat.JPEG | SaveFormat.PNG): Promise<string | null> {
  const web = Platform.OS === 'web';
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect, quality: 1, base64: web });
  if (picked.canceled) return null;
  const asset = picked.assets[0];
  // Browser blob URLs can be blocked by CSP or revoked before the canvas loads.
  const source = pickedImageSource(asset, web);
  const work = ImageManipulator.manipulate(source, web ? { maxWidth, maxHeight: Math.round(maxWidth * aspect[1] / aspect[0]) } : undefined);
  if (!web && asset.width > maxWidth) work.resize({ width: maxWidth });
  try {
    const image = await work.renderAsync();
    try {
      const small = await image.saveAsync({ base64: true, compress: 0.75, format });
      if (web && small.uri.startsWith('blob:')) URL.revokeObjectURL(small.uri);
      if (!small.base64) throw new Error('Could not read that photo.');
      return `data:image/${format === SaveFormat.PNG ? 'png' : 'jpeg'};base64,${small.base64}`;
    } finally { image.release(); }
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ERR_IMAGE_MANIPULATOR_LOAD') {
      throw new Error('This photo could not be opened. Try selecting a JPG or PNG file.');
    }
    throw error;
  } finally {
    work.release();
    if (web && asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri);
  }
}
