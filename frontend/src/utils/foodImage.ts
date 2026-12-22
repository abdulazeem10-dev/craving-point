/** Request a display-sized Cloudinary image. Other hosts keep their original URL. */
export function foodImageUri(uri: string, width: number): string {
  try {
    const url = new URL(uri);
    if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' || !url.pathname.includes('/image/upload/')) return uri;
    const pixels = Math.min(720, Math.max(240, Math.ceil(width * 2 / 40) * 40));
    url.pathname = url.pathname.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_fill,w_${pixels},h_${Math.round(pixels * 0.75)}/`);
    return url.toString();
  } catch { return uri; }
}
