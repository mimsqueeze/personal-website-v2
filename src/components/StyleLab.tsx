import { useEffect, useState } from "react";
import { Palette, RotateCcw, X } from "lucide-react";

const THEME_KEY = "minsihu-style-lab-theme";
const FONT_KEY = "minsihu-style-lab-font";

const DEFAULT_THEME = "editorial";
const DEFAULT_FONT = "quiet";

const THEMES = [
  {
    id: "editorial",
    name: "Warm Editorial (Default)",
    desc: "Warm ivory paper + cobalt accent",
    swatches: ["#faf8f5", "#ffffff", "#2563eb"],
  },
  {
    id: "monochrome",
    name: "Warm Monochrome",
    desc: "Ivory paper + pure charcoal ink",
    swatches: ["#faf8f5", "#ffffff", "#292524"],
  },
  {
    id: "stone",
    name: "Soft Stone",
    desc: "Neutral light stone + muted slate",
    swatches: ["#f7f7f5", "#ffffff", "#3b5b7e"],
  },
  {
    id: "nordic",
    name: "Nordic Paper",
    desc: "Pure white + quiet graphite",
    swatches: ["#ffffff", "#fafafa", "#18181b"],
  },
  {
    id: "daylight",
    name: "Crisp Daylight",
    desc: "Cool snow + modern royal blue",
    swatches: ["#fafafb", "#ffffff", "#1469fc"],
  },
  {
    id: "linen",
    name: "Misty Linen",
    desc: "Pale cool linen + steel blue",
    swatches: ["#f6f8fb", "#ffffff", "#2b5ea7"],
  },
  {
    id: "botanical",
    name: "Matcha Paper",
    desc: "Warm alabaster + muted sage",
    swatches: ["#f5f6f0", "#ffffff", "#2c6e49"],
  },
  {
    id: "terracotta",
    name: "Terracotta Sand",
    desc: "Warm sand + muted clay accent",
    swatches: ["#fbf6f0", "#fffdf9", "#b84a32"],
  },
  {
    id: "charcoal",
    name: "Warm Charcoal",
    desc: "Minimal warm dark mode",
    swatches: ["#161513", "#1f1d1a", "#60a5fa"],
  },
] as const;

const FONTS = [
  {
    id: "quiet",
    name: "Quiet Sans (Default)",
    pairing: "Outfit + Inter (sans-only)",
  },
  {
    id: "literary",
    name: "Warm Literary",
    pairing: "Lora + Outfit + JetBrains Mono",
  },
  {
    id: "editorial",
    name: "Editorial Serif",
    pairing: "Newsreader + Plus Jakarta Sans",
  },
  {
    id: "classic",
    name: "Classic Paper",
    pairing: "Source Serif 4 + Inter",
  },
  {
    id: "magazine",
    name: "Soft Magazine",
    pairing: "Fraunces + Inter",
  },
  {
    id: "swiss",
    name: "Clean Swiss",
    pairing: "Plus Jakarta Sans + Inter + IBM Plex Mono",
  },
  {
    id: "geometric",
    name: "Modern Geometric",
    pairing: "Space Grotesk + DM Sans",
  },
] as const;

export default function StyleLab() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<string>(DEFAULT_THEME);
  const [font, setFont] = useState<string>(DEFAULT_FONT);

  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_KEY) || DEFAULT_THEME;
    const savedFont = localStorage.getItem(FONT_KEY) || DEFAULT_FONT;
    setTheme(savedTheme);
    setFont(savedFont);
  }, []);

  const applyTheme = (nextTheme: string) => {
    setTheme(nextTheme);
    if (nextTheme === DEFAULT_THEME) {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", nextTheme);
    }
    localStorage.setItem(THEME_KEY, nextTheme);
  };

  const applyFont = (nextFont: string) => {
    setFont(nextFont);
    if (nextFont === DEFAULT_FONT) {
      document.documentElement.removeAttribute("data-font");
    } else {
      document.documentElement.setAttribute("data-font", nextFont);
    }
    localStorage.setItem(FONT_KEY, nextFont);
  };

  const resetAll = () => {
    applyTheme(DEFAULT_THEME);
    applyFont(DEFAULT_FONT);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 flex max-h-[75vh] w-80 max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-hairline-strong bg-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                Dev Preview Only
              </p>
              <h3 className="font-sans text-sm font-semibold text-ink">
                Style & Font Lab
              </h3>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetAll}
                title="Reset to default"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close style lab"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto p-4">
            {/* Palette Presets */}
            <div className="mb-4">
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Minimal Palettes ({THEMES.length})
              </p>
              <div className="space-y-1.5">
                {THEMES.map((item) => {
                  const active = theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => applyTheme(item.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? "border-accent bg-accent-soft/70"
                          : "border-hairline bg-canvas/50 hover:border-hairline-strong"
                      }`}
                    >
                      <div className="pr-2">
                        <p className="text-xs font-semibold text-ink">{item.name}</p>
                        <p className="text-[11px] text-ink-muted">{item.desc}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {item.swatches.map((hex) => (
                          <span
                            key={hex}
                            style={{ backgroundColor: hex }}
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font Pairings */}
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Font Pairings ({FONTS.length})
              </p>
              <div className="space-y-1.5">
                {FONTS.map((item) => {
                  const active = font === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => applyFont(item.id)}
                      className={`w-full rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? "border-accent bg-accent-soft/70"
                          : "border-hairline bg-canvas/50 hover:border-hairline-strong"
                      }`}
                    >
                      <p className="text-xs font-semibold text-ink">{item.name}</p>
                      <p className="font-mono text-[10px] text-ink-muted">{item.pairing}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="ml-auto flex items-center gap-2 rounded-full border border-hairline-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink shadow-lg transition-all hover:border-accent hover:text-accent"
      >
        <Palette className="h-4 w-4 text-accent" />
        <span>Style Lab</span>
      </button>
    </div>
  );
}
