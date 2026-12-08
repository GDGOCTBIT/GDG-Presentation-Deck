import { fields, type Widget } from "./types";

type Cfg = { url: string; height: number };

// Many sites refuse to be framed (X-Frame-Options); those show the browser's blocked page.
export const embed: Widget<Cfg> = {
  snippet: "```embed\nurl: https://learngitbranching.js.org/?NODEMO\nheight: 60\n```\n",

  parse(body) {
    const { field } = fields(body);
    const raw = field("url") ?? "";
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new Error(`embed needs url: https://…, got "${raw}"`);
    }
    if (url.protocol !== "https:") throw new Error(`embed only allows https links, got "${raw}"`);
    const height = Number(field("height") ?? 60);
    if (!(height >= 10 && height <= 100)) throw new Error("embed height: is a percent of the screen height, 10–100");
    return { url: url.href, height };
  },

  steps: () => 0,

  mount(host, cfg) {
    const frame = Object.assign(document.createElement("iframe"), {
      src: cfg.url,
      className: "embed",
      loading: "lazy",
      title: `Embedded page: ${new URL(cfg.url).hostname}`,
      referrerPolicy: "no-referrer",
    });
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups");
    frame.style.height = `${cfg.height}vh`;
    host.replaceChildren(frame);
    return { update() {} };
  },
};
