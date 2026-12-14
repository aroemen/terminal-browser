import { Box, Text } from "@zenbu-labs/pixel";
import type { CertificateWarning } from "../session/certificate-warning";
import { PillButton } from "./permission-prompt";
import { ScrollPane } from "./settings/scroll-pane";
import type { Theme } from "./theme";
import type { ChromeLayout, TabActions, TabView } from "./types";

export function CertificateWarningPage({ tab, warning, actions, layout, theme }: {
  tab: TabView;
  warning: CertificateWarning;
  actions: TabActions;
  layout: ChromeLayout;
  theme: Theme;
}) {
  const { page, rem } = layout;
  const act = (action: Parameters<TabActions["certificateAction"]>[1]) => actions.certificateAction(warning, action);
  return (
    <ScrollPane
      rem={rem}
      resetKey={tab.id}
      style={{
        position: "absolute",
        inset: { top: page.y, left: page.x },
        width: page.width,
        height: page.height,
        background: theme.overlay,
        alignItems: "center",
      }}
    >
      <Box style={{ width: Math.min(page.width, rem * 37), flexShrink: 0, flexDirection: "column", gap: rem, padding: rem }}>
        <Text style={{ color: theme.fg, fontSize: rem * 1.4 }}>Your connection isn’t private</Text>
        <Text style={{ color: theme.fg }}>Terminal Browser couldn’t verify the certificate for {warning.origin}. Someone could intercept information you send to this site.</Text>
        <Box style={{ alignItems: "start", flexDirection: "column", gap: rem * 0.5 }}>
          <PillButton label="Go back" tone="accent" rem={rem} theme={theme} onClick={() => act("back")} />
          {warning.override && (
            <PillButton label={tab.certificateDetails ? "Hide advanced (A)" : "Advanced (A)"} tone="neutral" rem={rem} theme={theme} onClick={() => act("details")} />
          )}
          {(!warning.override || tab.certificateDetails) && <Text style={{ color: theme.muted }}>{warning.error}</Text>}
          {tab.certificateDetails && (
            <>
              <Text style={{ color: theme.muted }}>Proceeding skips certificate verification for this connection. The site will open in a temporary tab that doesn’t share your browser session.</Text>
              <PillButton label="Proceed anyway (P)" tone="neutral" rem={rem} theme={theme} onClick={() => act("proceed")} />
            </>
          )}
        </Box>
      </Box>
    </ScrollPane>
  );
}
