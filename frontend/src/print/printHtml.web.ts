/** Prints only the bill, not the page around it: the bill is loaded in a hidden frame and that frame is printed. */
export function printHtml(html: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    frame.setAttribute('aria-hidden', 'true');
    frame.onload = () => {
      const win = frame.contentWindow;
      if (!win) {
        frame.remove();
        reject(new Error('Could not open the print dialog.'));
        return;
      }
      win.focus();
      win.print();
      resolve();
      // Some browsers return before the dialog is closed: keep the bill until they have read it.
      setTimeout(() => frame.remove(), 60_000);
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}
