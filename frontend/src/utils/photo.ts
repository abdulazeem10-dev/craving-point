import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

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
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect, quality: 1 });
  if (picked.canceled) return null;
  const { uri, width } = picked.assets[0];
  const work = ImageManipulator.manipulate(uri);
  if (width > maxWidth) work.resize({ width: maxWidth });
  const image = await work.renderAsync();
  const small = await image.saveAsync({ base64: true, compress: 0.75, format });
  if (!small.base64) throw new Error('Could not read that photo.');
  return `data:image/${format === SaveFormat.PNG ? 'png' : 'jpeg'};base64,${small.base64}`;
}
