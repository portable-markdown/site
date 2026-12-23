// What a visitor does on the page beyond what the viewer does by itself, and
// what the page has to show for it.
//
// The function runs inside the page: the runner sends it to the browser as
// text, so it uses nothing outside its own body, and it answers with text.

/** Goes through the page. Gives `[{ name, ok, said }]` as JSON. */
export async function page() {
  const results = [];
  const errors = [];
  addEventListener("error", (event) => errors.push(event.message));
  addEventListener("unhandledrejection", (event) =>
    errors.push(String(event.reason)),
  );

  const view = document.querySelector("pmd-view.live");
  const strip = document.querySelector(".looks");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const expect = (holds, said) => {
    if (!holds) throw new Error(said);
  };
  const same = (found, wanted, what) =>
    expect(
      found === wanted,
      `${what} is ${JSON.stringify(found)}, not ${JSON.stringify(wanted)}`,
    );
  /** Waits for an event of the viewer, and then for the page to follow it. */
  const next = (name, settle = 700) =>
    new Promise((resolve, reject) => {
      const late = setTimeout(
        () => reject(new Error(`the viewer sent no ${name}`)),
        8000,
      );
      view.addEventListener(
        name,
        () => (clearTimeout(late), setTimeout(resolve, settle)),
        { once: true },
      );
    });
  const choose = async (sample) => {
    document.querySelector(`[data-sample="${sample}"]`).click();
    await next("pmd-open");
  };
  const step = async (name, run) => {
    try {
      results.push({ name, ok: true, said: (await run()) ?? "" });
    } catch (error) {
      results.push({ name, ok: false, said: error.message });
    }
  };

  await step("each sample says what to try in it", async () => {
    const hint = document.querySelector(".hint");
    await choose("invoice");
    expect(
      hint.textContent.includes("quantity"),
      `the invoice says: ${hint.textContent}`,
    );
    same(
      document
        .querySelector('[data-sample="invoice"]')
        .getAttribute("aria-pressed"),
      "true",
      "the state of the sample chosen",
    );
    await choose("article");
    expect(
      hint.textContent.includes("paragraph"),
      `the article says: ${hint.textContent}`,
    );
    same(view.info.pages, 4, "the number of pages of the article");
  });

  await step("the document is shown in other styles", async () => {
    expect(!strip.hidden, "the styles are hidden");
    const pictures = [...strip.querySelectorAll("img")];
    same(pictures.length, 6, "the number of styles");
    await Promise.all(
      pictures.map((picture) => picture.decode().catch(() => {})),
    );
    expect(
      pictures.every((picture) => picture.naturalWidth > 0),
      "a style is not drawn",
    );
    const [plain, small] = pictures.map(
      (picture) => picture.getBoundingClientRect().width,
    );
    expect(small < plain, "the A5 page is no smaller than the A4 one");
  });

  await step("a style that is chosen lays the pages out again", async () => {
    const looks = [...strip.querySelectorAll("button")];
    looks[1].click();
    await next("pmd-edit");
    expect(
      Math.abs(view.info.width - 419.53) < 0.01,
      `an A5 page is ${view.info.width} points wide`,
    );
    expect(view.info.pages > 4, "smaller pages are no more pages");
    same(
      looks[1].getAttribute("aria-pressed"),
      "true",
      "the state of the style chosen",
    );
    expect(
      view.source.includes("/* tried on the page */"),
      "the rules are not in the text",
    );
    looks[5].click();
    await next("pmd-edit");
    expect(
      view.source.includes("column-count: 2;"),
      "the columns are not in the text",
    );
    expect(
      !view.source.includes("size: A5;"),
      "the rules of the style before stay in the text",
    );
    same(
      view.info.pages,
      3,
      "the number of pages of the article in two columns",
    );
    same(
      looks[5].getAttribute("aria-pressed"),
      "true",
      "the state of the style in columns",
    );
    looks[0].click();
    await next("pmd-edit");
    same(view.info.pages, 4, "the number of pages as written");
    expect(
      !view.source.includes("/* tried on the page */"),
      "the rules stay in the text",
    );
  });

  await step(
    "each feature is shown on a piece of a page of its sample",
    async () => {
      const pieces = [...document.querySelectorAll(".crop")];
      expect(pieces.length > 0, "there is no piece of a page");
      document.querySelector(".parts").scrollIntoView();
      const late = Date.now() + 10000;
      while (pieces.some((piece) => piece.hidden) && Date.now() < late)
        await wait(200);
      const missing = pieces
        .filter((piece) => piece.hidden)
        .map((piece) => piece.dataset.at);
      expect(
        !missing.length,
        `there is no piece of a page at ${missing.join(", ")}`,
      );
      const pictures = pieces.map((piece) => piece.querySelector("img"));
      await Promise.all(
        pictures.map((picture) => picture.decode().catch(() => {})),
      );
      expect(
        pictures.every((picture) => picture.naturalWidth > 0),
        "a piece of a page is not drawn",
      );
      for (const piece of pieces)
        expect(
          /^Page \w+ of the /.test(piece.textContent),
          `a piece says "${piece.textContent}"`,
        );
      scrollTo(0, 0);
    },
  );

  await step(
    "a piece of a page opens its sample at the text that makes it",
    async () => {
      document.querySelector('.crop[data-at="fig-revenue"]').click();
      await next("pmd-open");
      same(
        view.info.title,
        "Q3 2026 revenue report",
        "the title of the document opened",
      );
      same(
        document
          .querySelector('[data-sample="report"]')
          .getAttribute("aria-pressed"),
        "true",
        "the state of the report",
      );
      expect(
        document.querySelector(".hint").textContent.includes("SVG"),
        "the hint says nothing of the drawing",
      );
      const pane = view.shadowRoot.querySelector(".text");
      const head = [...pane.querySelectorAll(".head")].find((node) =>
        node.textContent.startsWith("%PMD:asset revenue-chart"),
      );
      const off =
        head.getBoundingClientRect().top - pane.getBoundingClientRect().top;
      expect(
        off >= 0 && off < pane.clientHeight,
        `the drawing is ${Math.round(off)} px down a pane ${pane.clientHeight} px high`,
      );
      document.querySelector('.crop[data-look="columns"]').click();
      await next("pmd-edit");
      same(
        view.info.title,
        "A page that does not move",
        "the title of the document in columns",
      );
      expect(
        view.source.includes("column-count: 2;"),
        "the columns are not in the text",
      );
      same(
        strip.querySelectorAll("button")[5].getAttribute("aria-pressed"),
        "true",
        "the state of the style in columns",
      );
    },
  );

  await step("the open document is shown as a program reads it", async () => {
    const reads = document.querySelector(".reads");
    /** Waits for the reading to say something, for up to five seconds. */
    const says = async (text) => {
      const late = Date.now() + 5000;
      while (!reads.textContent.includes(text) && Date.now() < late)
        await wait(100);
      return reads.textContent.includes(text);
    };
    await choose("report");
    for (const text of [
      "Heading 1",
      "Q3 2026 revenue report",
      "Picture",
      "Bar chart of Q3 revenue by region",
      "Reply",
      "Highlight",
    ]) {
      expect(
        await says(text),
        `the reading of the report does not say "${text}"`,
      );
    }
    const before = view.source;
    view.source = before.replace(
      "# Q3 2026 revenue report",
      "# Q4 2026 revenue report",
    );
    await next("pmd-edit");
    expect(
      await says("Q4 2026 revenue report"),
      "the reading does not follow a change to the text",
    );
    view.source = before;
    await next("pmd-edit");
    expect(
      await says("Q3 2026 revenue report"),
      "the reading does not follow the text put back",
    );
    await choose("form");
    expect(
      await says("[field full-name: Ada Lovelace]"),
      "the reading of the form does not give the answer of a field",
    );
  });

  await step(
    "the open document is exported as a PDF, a page in SVG and JSON",
    async () => {
      const given = [];
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) given.push({ name: this.download, url: this.href });
        else click.call(this);
      };
      try {
        await choose("report");
        for (const out of ["pdf", "svg", "json"]) {
          const button = document.querySelector(`[data-out="${out}"]`);
          expect(!button.disabled, `the ${out} button is turned off`);
          button.click();
          const late = Date.now() + 8000;
          while (
            given.length < ["pdf", "svg", "json"].indexOf(out) + 1 &&
            Date.now() < late
          )
            await wait(100);
        }
        same(
          given.map((file) => file.name).join(" "),
          "report.pdf report-page-1.svg report.json",
          "the names of the files given",
        );
        const [pdf, svg, json] = await Promise.all(
          given.map((file) => fetch(file.url).then((answer) => answer.text())),
        );
        expect(
          pdf.startsWith("%PDF-"),
          `the PDF starts with ${JSON.stringify(pdf.slice(0, 8))}`,
        );
        expect(
          svg.startsWith("<svg"),
          `the SVG starts with ${JSON.stringify(svg.slice(0, 8))}`,
        );
        const structure = JSON.parse(json);
        expect(
          Array.isArray(structure.body) && structure.body.length > 0,
          "the JSON has no body",
        );
      } finally {
        HTMLAnchorElement.prototype.click = click;
      }
    },
  );

  await step(
    "pages that are not the pages of the document are not exported",
    async () => {
      await choose("form");
      const { open } = await import(new URL("pmd.js", document.baseURI).href);
      const recorded = (await open(view.source)).recorded();
      const off = () =>
        ["pdf", "svg", "json"]
          .map((out) =>
            document.querySelector(`[data-out="${out}"]`).disabled ? 1 : 0,
          )
          .join("");
      const load = async (text) => {
        const opened = next("pmd-open");
        await view.load(text, "form.pmd");
        await opened;
      };
      await load(recorded);
      same(
        off(),
        "000",
        "the buttons that are off for a file with its own layout",
      );
      // An answer is changed by hand, and the layout section is left as it was.
      await load(
        recorded.replace(
          "\nfull-name: Ada Lovelace\n",
          "\nfull-name: Grace Hopper\n",
        ),
      );
      same(
        off(),
        "110",
        "the buttons that are off for a file with a stale layout",
      );
      const fault = view.shadowRoot.querySelector(".fault");
      expect(
        !fault.hidden && fault.textContent.includes("Record again"),
        "the viewer does not offer to record the layout again",
      );
      await choose("article");
      same(off(), "000", "the buttons that are off for the article");
    },
  );

  await step("no script failed", async () => {
    await wait(300);
    expect(errors.length === 0, errors.join("; "));
  });

  return JSON.stringify(results);
}
