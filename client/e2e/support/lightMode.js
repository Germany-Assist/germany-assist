import { expect } from "@playwright/test";

/**
 * Expected light-mode token channels and contrast floors from
 * ADR-DESIGN-LIGHT-01 (D1–D4, D9). Kept in one place so the spec and the
 * rendered audit agree on the contract.
 */
export const LIGHT_TOKENS = {
  paper: "220 230 215",
  "paper-subtle": "203 218 200",
  "paper-muted": "186 206 188",
  "paper-line": "108 140 119",
  white: "251 252 246",
  "ink-300": "98 127 108",
  "ink-400": "74 101 84",
  "ink-500": "69 95 80",
  accent: "28 101 127",
  "accent-soft": "220 233 240",
  "accent-warm": "138 78 14",
  "accent-warm-soft": "247 234 210",
};

export const DARK_FROZEN_TOKENS = {
  paper: "0 0 0",
  white: "11 15 13",
  solid: "187 247 208",
  "accent-warm": "253 186 116",
  "accent-warm-soft": "67 20 7",
};

export const CONTRAST_FLOORS = {
  whiteVsPaper: 1.2,
  subtleVsPaper: 1.1,
  lineVsPaper: 2.5,
  lineVsWhite: 3.0,
  controlVsPaper: 3.0,
  controlVsWhite: 3.0,
  controlVsSubtle: 3.0,
};

export function parseChannels(value) {
  return String(value || "")
    .trim()
    .split(/\s+/)
    .map(Number);
}

export function luminance([r, g, b]) {
  const f = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function tokenContrast(tokenMap, a, b) {
  return contrastRatio(parseChannels(tokenMap[a]), parseChannels(tokenMap[b]));
}

/**
 * Runs in the browser. Returns a deterministic report of the rendered
 * light-mode contract: tokens, surfaces, typography and contrast findings.
 */
function collectAudit(options) {
  const parseColor = (raw) => {
    if (!raw) return null;
    const value = String(raw).trim();
    if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
    const match = value.match(
      /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i,
    );
    if (!match) return null;
    return {
      r: Number(match[1]),
      g: Number(match[2]),
      b: Number(match[3]),
      a: match[4] === undefined ? 1 : Number(match[4]),
    };
  };

  const composite = (front, back) => {
    const a = front.a;
    return {
      r: front.r * a + back.r * (1 - a),
      g: front.g * a + back.g * (1 - a),
      b: front.b * a + back.b * (1 - a),
      a: 1,
    };
  };

  const lum = (c) => {
    const f = (v) => {
      const x = v / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };

  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  const isVisible = (el) => {
    if (!el || el.closest("[aria-hidden='true']")) return false;
    const style = getComputedStyle(el);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity) === 0
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) return false;
    if (el.closest(".sr-only")) return false;
    return true;
  };

  const effectiveBackground = (el) => {
    const layers = [];
    let node = el;
    let imageBehind = false;
    while (node) {
      const style = getComputedStyle(node);
      if (
        style.backgroundImage &&
        style.backgroundImage !== "none" &&
        /url\(/i.test(style.backgroundImage)
      ) {
        imageBehind = true;
      }
      const color = parseColor(style.backgroundColor);
      if (color && color.a > 0.001) {
        layers.push(color);
        if (color.a >= 0.999) break;
      }
      node = node.parentElement;
    }
    let result = { r: 255, g: 255, b: 255, a: 1 };
    // If no opaque background was found, fall back to the html/body canvas.
    if (layers.length === 0 || layers[layers.length - 1].a < 0.999) {
      const bodyColor = parseColor(getComputedStyle(document.body).backgroundColor);
      if (bodyColor && bodyColor.a > 0.999) result = bodyColor;
      else {
        const htmlColor = parseColor(
          getComputedStyle(document.documentElement).backgroundColor,
        );
        if (htmlColor && htmlColor.a > 0.999) result = htmlColor;
      }
    }
    for (let i = layers.length - 1; i >= 0; i -= 1) {
      result = composite(layers[i], result);
    }
    return { color: result, imageBehind };
  };

  const describe = (el) => {
    const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ");
    return {
      tag: el.tagName.toLowerCase(),
      cls: String(el.className || "").slice(0, 100),
      text: text.slice(0, 60),
    };
  };

  const rootStyle = getComputedStyle(document.documentElement);
  const readToken = (name) => rootStyle.getPropertyValue(`--${name}`).trim();

  const tokens = {};
  [
    "paper",
    "paper-subtle",
    "paper-muted",
    "paper-line",
    "white",
    "ink-50",
    "ink-100",
    "ink-200",
    "ink-300",
    "ink-400",
    "ink-500",
    "ink-600",
    "ink-700",
    "ink-800",
    "ink-900",
    "ink-950",
    "solid",
    "solid-hover",
    "solid-strong",
    "on-solid",
    "focus",
    "accent",
    "accent-soft",
    "accent-warm",
    "accent-warm-soft",
    "c-green-700",
    "c-green-800",
    "c-amber-700",
    "c-blue-700",
    "c-red-600",
    "c-red-700",
    "c-rose-700",
    "c-emerald-700",
  ].forEach((name) => {
    tokens[name] = readToken(name);
  });

  const bodyStyle = getComputedStyle(document.body);
  const header = document.querySelector("header");
  const headerStyle = header ? getComputedStyle(header) : null;
  const footer = document.querySelector("footer");
  const footerStyle = footer ? getComputedStyle(footer) : null;

  const backgroundCounts = {};
  const textFamilyCounts = {};
  const contrastIssues = [];
  const smallText = [];
  const serifBelowFloor = [];
  const controls = [];
  const structuralBorders = [];
  const textElements = [];

  const allElements = [...document.querySelectorAll("body *")];
  const seenText = new Set();
  for (const el of allElements) {
    if (!isVisible(el)) continue;
    const style = getComputedStyle(el);
    const bg = parseColor(style.backgroundColor);
    if (bg && bg.a > 0.01) {
      const key = `rgba(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)}, ${bg.a.toFixed(2)})`;
      backgroundCounts[key] = (backgroundCounts[key] || 0) + 1;
    }

    const directText = [...el.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent.trim())
      .join(" ")
      .trim();
    if (directText && !["SCRIPT", "STYLE", "NOSCRIPT", "OPTION"].includes(el.tagName)) {
      if (!seenText.has(el)) {
        seenText.add(el);
        const family = style.fontFamily.split(",")[0].replace(/["']/g, "").trim();
        textFamilyCounts[family] = (textFamilyCounts[family] || 0) + 1;
        const size = parseFloat(style.fontSize);
        textElements.push({
          ...describe(el),
          family,
          size,
          transform: style.textTransform,
          weight: style.fontWeight,
        });
        if (Number.isFinite(size) && size < 11) {
          smallText.push({ ...describe(el), size });
        }
        if (family === "Instrument Serif" && size < 28) {
          serifBelowFloor.push({ ...describe(el), size });
        }
        const bgInfo = effectiveBackground(el);
        const fg = parseColor(style.color);
        if (fg && bgInfo.color && !bgInfo.imageBehind) {
          const fgComposited = fg.a < 1 ? composite(fg, bgInfo.color) : fg;
          const r = ratio(fgComposited, bgInfo.color);
          const weightNum = Number(style.fontWeight) || 400;
          const isLarge =
            size >= 24 || (size >= 18.66 && weightNum >= 700);
          const need = isLarge ? 3 : 4.5;
          if (r + 0.01 < need) {
            contrastIssues.push({
              kind: "text",
              ...describe(el),
              ratio: Number(r.toFixed(2)),
              need,
              color: style.color,
              bg: `rgb(${Math.round(bgInfo.color.r)}, ${Math.round(bgInfo.color.g)}, ${Math.round(bgInfo.color.b)})`,
              size,
            });
          }
        }
      }
    }

    // Interactive control borders.
    const interactive = el.matches(
      'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [role="button"]:not([aria-disabled="true"])',
    );
    if (interactive) {
      const borderWidth = parseFloat(style.borderTopWidth) || 0;
      const borderColor = parseColor(style.borderTopColor);
      const bgInfo = effectiveBackground(el);
      const controlProps = {
        ...describe(el),
        borderColor: style.borderTopColor,
        backgroundColor: style.backgroundColor,
        borderWidth,
        radius: style.borderRadius,
      };
      controls.push(controlProps);
      if (borderWidth > 0 && borderColor && borderColor.a > 0.05 && !bgInfo.imageBehind) {
        const adjacent = (() => {
          let node = el.parentElement;
          while (node) {
            const c = parseColor(getComputedStyle(node).backgroundColor);
            if (c && c.a > 0.001) {
              if (c.a >= 0.999) return c;
              break;
            }
            node = node.parentElement;
          }
          return bgInfo.color;
        })();
        const borderComposited =
          borderColor.a < 1 ? composite(borderColor, adjacent) : borderColor;
        const r = ratio(borderComposited, adjacent);
        const ownFill = parseColor(style.backgroundColor);
        const borderVsOwnFill =
          ownFill && ownFill.a > 0.5
            ? ratio(borderColor, bgInfo.color)
            : null;
        // A solid filled control (for example a red danger button with a
        // matching border) is not an outlined/unfilled control relying on a
        // boundary; only border-led controls need the 3:1 floor.
        const filledWithMatchingBorder =
          borderVsOwnFill !== null && borderVsOwnFill < 1.5;
        if (r + 0.01 < 3 && !filledWithMatchingBorder) {
          // Outlined or filled controls with a visible border still need
          // 3:1 against their adjacent background.
          contrastIssues.push({
            kind: "control-border",
            ...describe(el),
            ratio: Number(r.toFixed(2)),
            need: 3,
            borderColor: style.borderTopColor,
            bg: `rgb(${Math.round(adjacent.r)}, ${Math.round(adjacent.g)}, ${Math.round(adjacent.b)})`,
          });
        }
      }
      // Placeholder contrast.
      if ("placeholder" in el && el.getAttribute("placeholder")) {
        const phStyle = getComputedStyle(el, "::placeholder");
        const phColor = parseColor(phStyle.color);
        const bgInfo2 = effectiveBackground(el);
        if (phColor && bgInfo2.color) {
          const r = ratio(phColor, bgInfo2.color);
          if (r + 0.01 < 4.5) {
            contrastIssues.push({
              kind: "placeholder",
              ...describe(el),
              ratio: Number(r.toFixed(2)),
              need: 4.5,
              color: phStyle.color,
              bg: `rgb(${Math.round(bgInfo2.color.r)}, ${Math.round(bgInfo2.color.g)}, ${Math.round(bgInfo2.color.b)})`,
            });
          }
        }
      }
    }

    // Structural borders declared with the structural token.
    if (
      style.borderTopWidth &&
      parseFloat(style.borderTopWidth) > 0 &&
      /border-paper-line/.test(String(el.className || "")) &&
      !interactive &&
      isVisible(el)
    ) {
      const borderColor = parseColor(style.borderTopColor);
      const bgInfo = effectiveBackground(el);
      if (borderColor && bgInfo.color && !bgInfo.imageBehind) {
        let parentBg = bgInfo.color;
        if (el.parentElement) {
          parentBg = effectiveBackground(el.parentElement).color;
        }
        const r = ratio(borderColor, parentBg);
        if (r + 0.01 < 2.5) {
          structuralBorders.push({
            ...describe(el),
            ratio: Number(r.toFixed(2)),
            borderColor: style.borderTopColor,
          });
        }
      }
    }
  }

  const labelIssues = [];
  for (const el of document.querySelectorAll(".eyebrow, .meta")) {
    if (!isVisible(el)) continue;
    const style = getComputedStyle(el);
    const family = style.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    if (/Mono/i.test(family)) {
      labelIssues.push({ ...describe(el), issue: "mono-family", family });
    }
    if (style.textTransform === "uppercase") {
      labelIssues.push({ ...describe(el), issue: "uppercase" });
    }
  }

  const totalText = Object.values(textFamilyCounts).reduce((a, b) => a + b, 0);
  const monoCount = textFamilyCounts["Geist Mono"] || 0;
  const serifCount = textFamilyCounts["Instrument Serif"] || 0;
  const sansCount = textFamilyCounts["Instrument Sans"] || 0;

  const heading = document.querySelector("h1");
  const headingStyle = heading ? getComputedStyle(heading) : null;

  return {
    tokens,
    body: {
      bg: bodyStyle.backgroundColor,
      color: bodyStyle.color,
      fontFamily: bodyStyle.fontFamily,
    },
    header: headerStyle
      ? {
          bg: headerStyle.backgroundColor,
          backdropFilter: headerStyle.backdropFilter,
          borderBottom: headerStyle.borderBottomColor,
        }
      : null,
    footer: footerStyle
      ? { bg: footerStyle.backgroundColor, borderTop: footerStyle.borderTopColor }
      : null,
    heading: headingStyle
      ? {
          family: headingStyle.fontFamily,
          size: parseFloat(headingStyle.fontSize),
          color: headingStyle.color,
        }
      : null,
    tokensFound: {
      accent: !!rootStyle.getPropertyValue("--accent").trim(),
      accentSoft: !!rootStyle.getPropertyValue("--accent-soft").trim(),
      accentWarm: !!rootStyle.getPropertyValue("--accent-warm").trim(),
      accentWarmSoft: !!rootStyle.getPropertyValue("--accent-warm-soft").trim(),
    },
    backgroundCounts,
    typography: {
      textFamilyCounts,
      totalText,
      monoShare: totalText ? monoCount / totalText : 0,
      serifCount,
      sansCount,
      smallText,
      serifBelowFloor,
      labelIssues,
      fontChecks: {
        sans: document.fonts ? document.fonts.check('16px "Instrument Sans"') : null,
        serif: document.fonts ? document.fonts.check('16px "Instrument Serif"') : null,
        mono: document.fonts ? document.fonts.check('16px "Geist Mono"') : null,
      },
    },
    contrastIssues,
    structuralBorders,
    controlsCount: controls.length,
    overflow:
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) -
      window.innerWidth,
    htmlDir: document.documentElement.dir,
    htmlLang: document.documentElement.lang,
    metaThemeColor: document
      .querySelector('meta[name="theme-color"]')
      ?.getAttribute("content"),
    inlineHtmlBackground: document.documentElement.style.backgroundColor,
    ...options,
  };
}

export async function auditLightMode(page, options = {}) {
  return page.evaluate(collectAudit, options);
}

/**
 * Asserts the shared light-mode contract. Route-specific assertions can
 * inspect the returned report for surface roles or accent presence.
 */
export async function expectLightModeContract(
  page,
  { monoShareMax = 0.1, allowDark = false, requireSerifH1 = true } = {},
) {
  const report = await auditLightMode(page);

  if (!allowDark) {
    expect(report.body.bg, "body canvas must use sage paper").toBe(
      "rgb(220, 230, 215)",
    );
    expect(report.body.color, "body text must use ink-800").toBe(
      "rgb(25, 54, 39)",
    );
    expect(report.body.fontFamily).toContain("Instrument Sans");
    expect(report.header, "page must render a header").toBeTruthy();
    expect(report.header.bg, "header must be solid chalk").toBe(
      "rgb(251, 252, 246)",
    );
    expect(
      report.header.backdropFilter === "none" ||
        !report.header.backdropFilter,
      "header must not use backdrop blur",
    ).toBe(true);
    expect(report.header.borderBottom).toBe("rgb(140, 167, 146)");
    if (report.footer) {
      expect(report.footer.bg, "footer band must use paper-subtle").toBe(
        "rgb(203, 218, 200)",
      );
    }
    expect(report.typography.smallText, "no UI text below 11px").toEqual([]);
    expect(
      report.typography.serifBelowFloor,
      "Instrument Serif must never render below 28px",
    ).toEqual([]);
    expect(
      report.typography.labelIssues,
      ".eyebrow/.meta must be sans sentence case",
    ).toEqual([]);
    expect(
      report.typography.monoShare,
      `mono text share ${(report.typography.monoShare * 100).toFixed(1)}% exceeds ${(monoShareMax * 100).toFixed(0)}%`,
    ).toBeLessThanOrEqual(monoShareMax);
    expect(
      report.contrastIssues,
      `light-mode contrast failures: ${JSON.stringify(report.contrastIssues.slice(0, 8))}`,
    ).toEqual([]);
    if (requireSerifH1 && report.heading) {
      expect(report.heading.family).toContain("Instrument Serif");
      expect(report.heading.size).toBeGreaterThanOrEqual(28);
    }
  }
  expect(
    report.overflow,
    `page must not scroll horizontally (${report.overflow}px)`,
  ).toBeLessThanOrEqual(1);
  return report;
}
