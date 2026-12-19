import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// Phones and tablets. The browser version is files.web.ts.

/** Opens the share sheet with the file: save it to Drive, send it on WhatsApp, and so on. */
export async function saveTextFile(name: string, text: string, mimeType: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

/** Lets the user choose a file and reads it. Null when they cancel. */
export async function pickTextFile(): Promise<string | null> {
  // Android often does not know a .json file's type, so every file is offered and the content is checked after.
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return res.canceled ? null : new File(res.assets[0].uri).text();
}

/** Reads a file another app opened this app with, e.g. a backup attached to an email. */
export const readTextAt = (uri: string): Promise<string> => new File(uri).text();
