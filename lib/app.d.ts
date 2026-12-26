/** What the Android app (see ../android) lends the page, for things its web view cannot do. */
interface Window {
  TibbApp?: {
    saveFile(name: string, text: string): void;
    print(): void;
    setDark(dark: boolean): void;
  };
}
