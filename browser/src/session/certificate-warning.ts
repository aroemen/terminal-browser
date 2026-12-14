export interface CertificateFailure {
  event: Electron.Event;
  url: string;
  error: string;
  fingerprint: string;
  callback(trusted: boolean): void;
  isMainFrame: boolean;
}

export type CertificateOverride = Pick<CertificateFailure, "url" | "error" | "fingerprint">;

export interface CertificateWarning {
  origin: string;
  error: string;
  override: CertificateOverride | null;
  goBack(fallback: string): void;
}

const overridableErrors = new Set([
  "net::ERR_CERT_AUTHORITY_INVALID",
  "net::ERR_CERT_COMMON_NAME_INVALID",
  "net::ERR_CERT_DATE_INVALID",
]);

export function showCertificateWarning(
  contents: Electron.WebContents,
  { event, url, error, fingerprint, callback, isMainFrame }: CertificateFailure,
  override: CertificateOverride | null,
  publish: (warning: CertificateWarning | null) => void,
): void {
  if (!isMainFrame) return;
  const target = URL.parse(url);
  if (target?.protocol !== "https:") return;
  const canProceed = !!fingerprint && overridableErrors.has(error);
  if (canProceed && override?.url === url && override.error === error && override.fingerprint === fingerprint) {
    event.preventDefault();
    callback(true);
    return;
  }

  const previous = contents.getURL();
  let visible = true;
  const dismiss = () => {
    if (!visible) return;
    visible = false;
    contents.off("did-start-navigation", navigating);
    contents.off("destroyed", dismiss);
    publish(null);
  };
  const navigating = ({ isMainFrame, isSameDocument }: Electron.Event<Electron.WebContentsDidStartNavigationEventParams>) => {
    if (isMainFrame && !isSameDocument) dismiss();
  };
  contents.on("did-start-navigation", navigating);
  contents.once("destroyed", dismiss);
  publish({
    origin: target.origin,
    error,
    override: canProceed ? { url, error, fingerprint } : null,
    goBack: (fallback) => {
      if (!visible) return;
      contents.stop();
      dismiss();
      const history = contents.navigationHistory;
      const destination = previous && previous !== "about:blank" && previous !== url ? previous : fallback;
      if (contents.getURL() === destination) return;
      if (history.getEntryAtIndex(history.getActiveIndex() - 1)?.url === destination) history.goBack();
      else void contents.loadURL(destination).catch(() => {});
    },
  });
}
