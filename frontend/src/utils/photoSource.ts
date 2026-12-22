/** Use the picked file's contents on web so processing does not depend on a blob URL. */
export function pickedImageSource(asset: { uri: string; base64?: string | null; mimeType?: string | null }, web: boolean): string {
  if (!web || !asset.base64) return asset.uri;
  const mime = asset.mimeType && /^image\/[a-z0-9.+-]+$/i.test(asset.mimeType) ? asset.mimeType : 'image/jpeg';
  return `data:${mime};base64,${asset.base64}`;
}
