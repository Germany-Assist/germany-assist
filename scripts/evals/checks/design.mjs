import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { assertFilesExist, readText, walkSourceFiles } from "../lib/checkUtils.mjs";

const LIGHT_TOKENS = {
  paper: "220 230 215",
  "paper-subtle": "203 218 200",
  "paper-muted": "186 206 188",
  "paper-line": "108 140 119",
  white: "251 252 246",
  "ink-300": "98 127 108",
  "ink-400": "74 101 84",
  accent: "28 101 127",
  "accent-soft": "220 233 240",
  "accent-warm": "138 78 14",
  "accent-warm-soft": "247 234 210",
};

const DARK_FROZEN = {
  paper: "0 0 0",
  white: "11 15 13",
  solid: "187 247 208",
};

function tokenValue(themeBlock, token) {
  const match = themeBlock.match(
    new RegExp(`--${token}:\\s*([0-9]+(?:\\s+[0-9]+){2})\\s*;`),
  );
  return match ? match[1].trim() : null;
}

function channels(value) {
  return value.split(/\s+/).map(Number);
}

function luminance([r, g, b]) {
  const f = (channel) => {
    const v = channel / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const designChecks = {
  async "light-mode-contract"(repoRoot) {
    const css = readText(repoRoot, "client/src/theme-tokens.css");
    const [lightBlock, darkBlock] = css.split(".dark {");
    assert.ok(lightBlock && darkBlock, "theme-tokens.css must declare :root and .dark");

    for (const [token, expected] of Object.entries(LIGHT_TOKENS)) {
      assert.equal(
        tokenValue(lightBlock, token),
        expected,
        `light --${token} must stay ${expected}`,
      );
    }
    for (const [token, expected] of Object.entries(DARK_FROZEN)) {
      assert.equal(
        tokenValue(darkBlock, token),
        expected,
        `dark --${token} is frozen at ${expected}`,
      );
    }

    const paper = channels(LIGHT_TOKENS.paper);
    const white = channels(LIGHT_TOKENS.white);
    const subtle = channels(LIGHT_TOKENS["paper-subtle"]);
    const line = channels(LIGHT_TOKENS["paper-line"]);
    const control = channels(LIGHT_TOKENS["ink-300"]);
    assert.ok(contrast(white, paper) >= 1.2, "chalk/paper step must be >= 1.20:1");
    assert.ok(contrast(subtle, paper) >= 1.1, "subtle/paper step must be >= 1.10:1");
    assert.ok(contrast(line, paper) >= 2.5, "paper-line/paper must be >= 2.5:1");
    assert.ok(contrast(line, white) >= 3.0, "paper-line/white must be >= 3.0:1");
    assert.ok(contrast(control, paper) >= 3.0, "ink-300 control border on paper >= 3:1");
    assert.ok(contrast(control, white) >= 3.0, "ink-300 control border on white >= 3:1");
    assert.ok(contrast(control, subtle) >= 3.0, "ink-300 control border on subtle >= 3:1");

    const html = readText(repoRoot, "client/index.html");
    assert.ok(
      !/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html),
      "index.html must self-host fonts instead of loading Google Fonts",
    );
    const fontsCss = readText(repoRoot, "client/src/fonts.css");
    assert.match(fontsCss, /Instrument Sans/, "fonts.css declares Instrument Sans");
    assert.match(fontsCss, /Instrument Serif/, "fonts.css declares Instrument Serif");
    assert.match(fontsCss, /Geist Mono/, "fonts.css declares Geist Mono");
    for (const family of ["instrument-sans", "instrument-serif", "geist-mono"]) {
      const dir = path.join(repoRoot, "client/public/fonts", family);
      assert.ok(
        fs.existsSync(dir) &&
          fs.readdirSync(dir).some((name) => name.endsWith(".woff2")),
        `self-hosted ${family} WOFF2 files must exist`,
      );
    }
    assert.ok(!/family=Inter\b/.test(html), "index.html must not load Inter");
    assert.match(html, /background-color:\s*#DCE6D7/i, "pre-paint background is sage paper");
    assert.match(html, /name="theme-color"\s+content="#DCE6D7"/i, "light theme-color is #DCE6D7");

    const tailwind = readText(repoRoot, "client/tailwind.config.cjs");
    assert.match(tailwind, /var\(--font-sans\)/);
    assert.match(tailwind, /var\(--font-display\)/);
    assert.match(tailwind, /var\(--font-mono\)/);
    assert.ok(!/"Inter"/.test(tailwind), "tailwind config must not reference Inter");
    assert.match(tailwind, /"warm-soft"/, "accent-warm-soft utility is configured");

    const sourceFiles = walkSourceFiles(path.join(repoRoot, "client/src"));
    const offenders = [];
    for (const file of sourceFiles) {
      if (file.includes(`${path.sep}i18n${path.sep}`)) continue;
      const source = fs.readFileSync(file, "utf8");
      const relative = path.relative(repoRoot, file);
      if (/text-\[(?:9|10)(?:\.\d+)?px\]/.test(source)) {
        offenders.push(`${relative}: text below 11px`);
      }
      if (/text-ink-(?:200|300)\b/.test(source)) {
        offenders.push(`${relative}: ink-200/300 used as text`);
      }
      if (/font-display[^"'\n]*(?:text-(?:xs|sm|base|lg|xl|2xl)|text-\[(?:1\d|2[0-7])px\])/.test(source)) {
        offenders.push(`${relative}: font-display below 28px`);
      }
      if (/font-family:\s*["']Inter["']|fontFamily:\s*["']Inter/.test(source)) {
        offenders.push(`${relative}: hard-coded Inter font`);
      }
    }
    assert.equal(
      offenders.length,
      0,
      `light-mode source contract violations:\n${offenders.slice(0, 12).join("\n")}`,
    );

    assertFilesExist(
      repoRoot,
      ["client/e2e/light-mode.spec.js", "client/e2e/support/lightMode.js"],
      "light-mode browser audit",
    );
    const playbook = readText(repoRoot, ".agents/skills/site-design/SKILL.md");
    assert.match(playbook, /#DCE6D7/);
    assert.match(playbook, /#FBFCF6/);
    assert.match(playbook, /Instrument Sans/);
    assert.match(playbook, /paper-line/);
  },

  async "account-menu-consistent-shells"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "client/src/components/ui/AccountMenu.jsx",
        "client/src/components/ui/NavigationBar.jsx",
        "client/src/pages/DashboardPage.jsx",
        "client/src/features/updatedDashboard/UpdatedDashboardTopbar.jsx",
        "client/e2e/public-account-menu.spec.js",
      ],
      "shared account menu surfaces",
    );

    const accountMenu = readText(
      repoRoot,
      "client/src/components/ui/AccountMenu.jsx",
    );
    for (const pattern of [
      /to:\s*["']\/dashboard\/profile["']/,
      /to:\s*["']\/dashboard["']/,
      /to:\s*["']\/["']/,
      /role="menu"/,
      /role="menuitem"/,
      /common\.signOut/,
    ]) {
      assert.match(
        accountMenu,
        pattern,
        `AccountMenu must keep the shared Profile, Dashboard, Home and Sign out menu (${pattern})`,
      );
    }

    const navigationBar = readText(
      repoRoot,
      "client/src/components/ui/NavigationBar.jsx",
    );
    assert.match(
      navigationBar,
      /import AccountMenu from "\.\/AccountMenu"/,
      "the public header must use the shared AccountMenu",
    );
    assert.match(
      navigationBar,
      /<AccountMenu\s*\/>/,
      "the public header must render AccountMenu for signed-in members",
    );

    const clientShell = readText(repoRoot, "client/src/pages/DashboardPage.jsx");
    assert.match(
      clientShell,
      /import AccountMenu from "\.\.\/components\/ui\/AccountMenu"/,
      "the client/admin dashboard shell must use the shared AccountMenu",
    );
    assert.match(
      clientShell,
      /<AccountMenu\s*\/>/,
      "the client/admin dashboard top bar must render AccountMenu",
    );
    assert.doesNotMatch(
      clientShell,
      /client\.dashboard\.openProfile|<Avatar\b/,
      "the client/admin dashboard top bar must not bring back a bespoke profile link/button",
    );

    const providerShell = readText(
      repoRoot,
      "client/src/features/updatedDashboard/UpdatedDashboardTopbar.jsx",
    );
    assert.match(
      providerShell,
      /import AccountMenu from "\.\.\/\.\.\/components\/ui\/AccountMenu"/,
      "the provider dashboard top bar must use the shared AccountMenu",
    );
    assert.match(
      providerShell,
      /<AccountMenu\s*\/>/,
      "the provider dashboard top bar must render AccountMenu",
    );
    assert.doesNotMatch(
      providerShell,
      /provider\.topbar\.openProfile|navigate\(["']\/dashboard\/profile["']\)|<Avatar\b/,
      "the provider dashboard top bar must not bring back a bespoke profile link/button",
    );

    const routes = readText(repoRoot, "client/src/config/routesConfig.js");
    assert.match(
      routes,
      /roles:\s*\[(?=[^\]]*["']admin["'])(?=[^\]]*["']super_admin["'])(?=[^\]]*["']client["'])[^\]]*\]/,
      "the client/admin dashboard shell must cover admin, super_admin and client",
    );
    assert.match(
      routes,
      /roles:\s*\[(?=[^\]]*["']service_provider_root["'])(?=[^\]]*["']service_provider_rep["'])[^\]]*\]/,
      "the provider dashboard shell must cover service_provider_root and service_provider_rep",
    );

    const spec = readText(
      repoRoot,
      "client/e2e/public-account-menu.spec.js",
    );
    assert.match(
      spec,
      /dashboard account menu consistency/i,
      "account menu E2E must cover the dashboard shells, not only the public header",
    );
    for (const actor of [
      "client",
      "admin",
      "super_admin",
      "service_provider_root",
      "service_provider_rep",
    ]) {
      assert.match(
        spec,
        new RegExp(`actor:\\s*["']${actor}["']`),
        `account menu E2E must cover ${actor} on the public header and dashboard`,
      );
    }
    for (const mockRole of [
      "client",
      "admin",
      "super_admin",
      "provider",
      "provider_rep",
    ]) {
      assert.match(
        spec,
        new RegExp(`role:\\s*["']${mockRole}["']`),
        `account menu E2E must run the ${mockRole} mock session`,
      );
    }
    assert.match(spec, /\["\/",\s*"\/dashboard"\]/);
    assert.match(spec, /header button\[aria-haspopup="menu"\]/);

    const playbook = readText(repoRoot, ".agents/skills/site-design/SKILL.md");
    assert.match(
      playbook,
      /One account menu everywhere/,
      "the design playbook must keep the shared-account-menu rule",
    );
  },

  async "dashboard-privacy-entry-no-overlap"(repoRoot) {
    const files = [
      "client/src/features/analytics/components/ConsentBanner.jsx",
      "client/src/features/dashboard-shell/DashboardSidebar.jsx",
      "client/src/pages/DashboardPage.jsx",
      "client/src/features/updatedDashboard/UpdatedDashboardLayout.jsx",
      "client/e2e/dashboard-privacy-settings.spec.js",
    ];
    assertFilesExist(repoRoot, files, "dashboard privacy settings surfaces");

    const banner = readText(repoRoot, files[0]);
    assert.match(
      banner,
      /sidebarOwnsPrivacySettings\s*=\s*\/\^\\\/dashboard/,
      "ConsentBanner must recognise routes that own Privacy settings in the dashboard sidebar",
    );
    assert.match(
      banner,
      /floatingTriggerVisible\s*=\s*[\s\S]{0,160}&&\s*!sidebarOwnsPrivacySettings/,
      "ConsentBanner must suppress its floating Privacy settings trigger on dashboard routes",
    );
    assert.doesNotMatch(
      banner,
      /needsFloatingTrigger/,
      "ConsentBanner must not bring back the old trigger condition that ignored dashboard chrome",
    );
    assert.match(
      banner,
      /!bannerVisible\s*&&\s*floatingTriggerVisible\s*&&/,
      "ConsentBanner must render the floating trigger only when floatingTriggerVisible is true",
    );

    const sidebar = readText(repoRoot, files[1]);
    assert.match(
      sidebar,
      /import\s*\{[^}]*openPrivacySettings[^}]*\}\s*from\s*["']\.\.\/analytics\/components\/consentSettingsBus["']/,
      "DashboardSidebar must open the shared analytics privacy settings dialog",
    );
    const marker = sidebar.indexOf("analytics.consent.settingsEntry");
    assert.ok(
      marker !== -1,
      "DashboardSidebar footer must render the localized Privacy settings label",
    );
    const openTag = sidebar.lastIndexOf("<button", marker);
    const closeTag = sidebar.indexOf("</button>", marker);
    assert.ok(
      openTag !== -1 && closeTag > marker,
      "DashboardSidebar footer must expose Privacy settings as a real button",
    );
    const privacyButton = sidebar.slice(openTag, closeTag + "</button>".length);
    assert.match(
      privacyButton,
      /openPrivacySettings\(\)/,
      "DashboardSidebar Privacy settings button must call openPrivacySettings",
    );
    assert.match(
      privacyButton,
      /\bmin-h-11\b/,
      "DashboardSidebar Privacy settings button must keep a 44px target",
    );

    const clientShell = readText(repoRoot, files[2]);
    assert.match(
      clientShell,
      /<DashboardSidebar\b/,
      "the client/admin dashboard shell must render the shared DashboardSidebar",
    );
    const providerShell = readText(repoRoot, files[3]);
    assert.match(
      providerShell,
      /<DashboardSidebar\b/,
      "the service provider dashboard shell must render the shared DashboardSidebar",
    );

    const spec = readText(repoRoot, files[4]);
    for (const actor of [
      "client",
      "admin",
      "super_admin",
      "service_provider_root",
      "service_provider_rep",
    ]) {
      assert.match(
        spec,
        new RegExp(`actor:\\s*["']${actor}["']`),
        `dashboard privacy settings E2E must cover ${actor}`,
      );
    }
    for (const mockRole of [
      "client",
      "admin",
      "super_admin",
      "provider",
      "provider_rep",
    ]) {
      assert.match(
        spec,
        new RegExp(`role:\\s*["']${mockRole}["']`),
        `dashboard privacy settings E2E must run the ${mockRole} mock session`,
      );
    }
    assert.match(
      spec,
      /elementFromPoint/,
      "dashboard privacy settings E2E must hit-test sidebar controls for overlap",
    );
    assert.match(
      spec,
      /floatingPrivacy/,
      "dashboard privacy settings E2E must assert no floating Privacy settings overlay",
    );
    assert.match(
      spec,
      /footerControls/,
      "dashboard privacy settings E2E must check the shared sidebar footer controls",
    );
    assert.match(
      spec,
      /setViewportSize/,
      "dashboard privacy settings E2E must cover desktop and narrow viewports",
    );

    const playbook = readText(repoRoot, ".agents/skills/site-design/SKILL.md");
    assert.match(
      playbook,
      /Privacy settings[\s\S]{0,220}sidebar|sidebar[\s\S]{0,220}Privacy settings/,
      "the design playbook must keep the dashboard Privacy settings sidebar rule",
    );
  },

  async "dashboard-sidebar-unread-counts"(repoRoot) {
    const files = [
      "client/src/features/dashboard-shell/navConfig.js",
      "client/src/features/dashboard-shell/DashboardSidebar.jsx",
      "client/src/contexts/UnreadMessagesContext.jsx",
      "client/src/features/updatedDashboard/pages/Messages.jsx",
      "client/src/features/Dashboard/tabs/client/ClientMessages.jsx",
      "client/e2e/dashboard-unread-counts.spec.js",
    ];
    assertFilesExist(repoRoot, files, "dashboard sidebar unread count surfaces");

    const nav = readText(repoRoot, files[0]);
    assert.match(
      nav,
      /badge:\s*["']messages["']/,
      "provider Messages nav row must request the unread message badge",
    );
    assert.match(
      nav,
      /badge:\s*["']notifications["']/,
      "provider Notifications nav row must request the unread notification badge",
    );
    assert.match(
      nav,
      /ROUTE_BADGES\s*=\s*\{[\s\S]{0,120}Notifications:\s*["']notifications["'][\s\S]{0,120}Messages:\s*["']messages["']/,
      "route-generated client/admin nav rows must tag Notifications and Messages",
    );

    const sidebar = readText(repoRoot, files[1]);
    for (const pattern of [
      /useNotifications\(\)/,
      /useUnreadMessages\(\)/,
      /item\.badge\s*===\s*["']notifications["']/,
      /item\.badge\s*===\s*["']messages["']/,
      /count\s*>\s*99\s*\?\s*["']99\+["']/,
      /common\.notif\.counts\.unread/,
      /data-unread-badge/,
      /aria-live=/,
      /bg-solid text-on-solid/,
    ]) {
      assert.match(
        sidebar,
        pattern,
        `DashboardSidebar must keep the unread tab badge contract (${pattern})`,
      );
    }

    const context = readText(repoRoot, files[2]);
    for (const pattern of [
      /getConversations\(\)/,
      /socket\.on\(\s*["']chat:message["']/,
      /socket\.on\(\s*["']chat:seen["']/,
      /socket\.off\(\s*["']chat:message["']/,
      /socket\.off\(\s*["']chat:seen["']/,
      /syncConversations/,
      /markConversationRead/,
    ]) {
      assert.match(
        context,
        pattern,
        `UnreadMessagesContext must keep the live unread-count contract (${pattern})`,
      );
    }
    assert.doesNotMatch(
      context,
      /\b["']admin["']\s*,\s*\n?\s*["']super_admin["']/,
      "admins must not fetch the messages list for a Messages badge they do not have",
    );

    for (const pageFile of [files[3], files[4]]) {
      const page = readText(repoRoot, pageFile);
      assert.match(
        page,
        /import\s*\{[^}]*useUnreadMessages[^}]*\}\s*from\s*["'][^"']*UnreadMessagesContext["']/,
        `${pageFile} must connect reading a thread to the sidebar badge`,
      );
      assert.match(page, /syncConversations/);
      assert.match(page, /markConversationRead/);
    }

    const spec = readText(repoRoot, files[5]);
    for (const mockRole of [
      "client",
      "admin",
      "super_admin",
      "provider",
      "provider_rep",
    ]) {
      assert.match(
        spec,
        new RegExp(`role:\\s*["']${mockRole}["']`),
        `dashboard unread counts E2E must run the ${mockRole} mock session`,
      );
    }
    for (const pattern of [
      /data-unread-badge/,
      /aria-label/,
      /toHaveAccessibleName/,
      /BroadcastChannel/,
      /width:\s*320/,
      /ga_language["'],\s*["']ar/,
      /markConversationRead|click\(\)/,
    ]) {
      assert.match(
        spec,
        pattern,
        `dashboard unread counts E2E must cover ${pattern}`,
      );
    }

    for (const locale of ["en", "de", "ar"]) {
      const providerCopy = readText(
        repoRoot,
        `client/src/i18n/locales/${locale}/provider.js`,
      );
      const adminCopy = readText(
        repoRoot,
        `client/src/i18n/locales/${locale}/admin.js`,
      );
      const sidebarWord = { en: "sidebar", de: "Seitenleiste", ar: "الشريط الجانبي" }[
        locale
      ];
      assert.match(
        providerCopy,
        new RegExp(
          `"provider\\.docs\\.messages\\.note":[\\s\\S]{0,420}${sidebarWord}`,
        ),
        `provider messages guide (${locale}) must mention the sidebar unread count`,
      );
      assert.match(
        providerCopy,
        new RegExp(
          `"provider\\.docs\\.notifications\\.note":[\\s\\S]{0,420}${sidebarWord}`,
        ),
        `provider notifications guide (${locale}) must mention the sidebar unread count`,
      );
      assert.match(
        adminCopy,
        new RegExp(
          `"admin\\.docs\\.notifications\\.note":[\\s\\S]{0,420}${sidebarWord}`,
        ),
        `admin notifications guide (${locale}) must mention the sidebar unread count`,
      );
    }

    const playbook = readText(repoRoot, ".agents/skills/site-design/SKILL.md");
    assert.match(
      playbook,
      /Messages and Notifications[\s\S]{0,240}unread|unread[\s\S]{0,240}Messages and Notifications/,
      "the design playbook must keep the sidebar unread badge rule",
    );
  },
};
