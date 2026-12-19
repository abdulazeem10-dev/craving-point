import * as DocumentPicker from 'expo-document-picker';

/** Downloads the file in the browser. */
export async function saveTextFile(name: string, text: string, mimeType: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([text], { type: `${mimeType};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Lets the user choose a file and reads it. Null when they cancel. */
export async function pickTextFile(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', base64: false });
  return res.canceled ? null : ((await res.assets[0].file?.text()) ?? null);
}

/** Opening a file with the app exists only on phones. */
export async function readTextAt(_uri: string): Promise<string> {
  throw new Error('Choose the file here instead.');
}
