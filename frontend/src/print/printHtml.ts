import * as Print from 'expo-print';

/** The phone's print dialog: Wi-Fi printers, or a PDF. The browser version is printHtml.web.ts. */
export async function printHtml(html: string): Promise<void> {
  await Print.printAsync({ html });
}
