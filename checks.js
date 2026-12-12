// What a visitor does on the page beyond what the viewer does by itself, and
// what the page has to show for it.
//
// The function runs inside the page: the runner sends it to the browser as
// text, so it uses nothing outside its own body, and it answers with text.

/** Goes through the page. Gives `[{ name, ok, said }]` as JSON. */
export async function page() {
  const results = [];
  const errors = [];
  addEventListener('error', (event) => errors.push(event.message));
  addEventListener('unhandledrejection', (event) => errors.push(String(event.reason)));

  const view = document.querySelector('pmd-view.live');
  const strip = document.querySelector('.looks');
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const expect = (holds, said) => {
    if (!holds) throw new Error(said);
  };
  const same = (found, wanted, what) => expect(found === wanted, `${what} is ${JSON.stringify(found)}, not ${JSON.stringify(wanted)}`);
  /** Waits for an event of the viewer, and then for the page to follow it. */
  const next = (name, settle = 700) =>
    new Promise((resolve, reject) => {
      const late = setTimeout(() => reject(new Error(`the viewer sent no ${name}`)), 8000);
      view.addEventListener(name, () => (clearTimeout(late), setTimeout(resolve, settle)), { once: true });
    });
  const choose = async (sample) => {
    document.querySelector(`[data-sample="${sample}"]`).click();
    await next('pmd-open');
  };
  const step = async (name, run) => {
    try {
      results.push({ name, ok: true, said: (await run()) ?? '' });
    } catch (error) {
      results.push({ name, ok: false, said: error.message });
    }
  };

  await step('each sample says what to try in it', async () => {
    const hint = document.querySelector('.hint');
    await choose('invoice');
    expect(hint.textContent.includes('quantity'), `the invoice says: ${hint.textContent}`);
    same(document.querySelector('[data-sample="invoice"]').getAttribute('aria-pressed'), 'true', 'the state of the sample chosen');
    await choose('article');
    expect(hint.textContent.includes('paragraph'), `the article says: ${hint.textContent}`);
    same(view.info.pages, 6, 'the number of pages of the article');
  });

  await step('the document is shown in other styles', async () => {
    expect(!strip.hidden, 'the styles are hidden');
    const pictures = [...strip.querySelectorAll('img')];
    same(pictures.length, 6, 'the number of styles');
    await Promise.all(pictures.map((picture) => picture.decode().catch(() => {})));
    expect(pictures.every((picture) => picture.naturalWidth > 0), 'a style is not drawn');
    const [plain, small] = pictures.map((picture) => picture.getBoundingClientRect().width);
    expect(small < plain, 'the A5 page is no smaller than the A4 one');
  });

  await step('a style that is chosen lays the pages out again', async () => {
    const looks = [...strip.querySelectorAll('button')];
    looks[1].click();
    await next('pmd-edit');
    expect(Math.abs(view.info.width - 419.53) < 0.01, `an A5 page is ${view.info.width} points wide`);
    expect(view.info.pages > 6, 'smaller pages are no more pages');
    same(looks[1].getAttribute('aria-pressed'), 'true', 'the state of the style chosen');
    expect(view.source.includes('/* tried on the page */'), 'the rules are not in the text');
    looks[5].click();
    await next('pmd-edit');
    expect(view.source.includes('column-count: 2;'), 'the columns are not in the text');
    expect(!view.source.includes('size: A5;'), 'the rules of the style before stay in the text');
    same(view.info.pages, 5, 'the number of pages of the article in two columns');
    same(looks[5].getAttribute('aria-pressed'), 'true', 'the state of the style in columns');
    looks[0].click();
    await next('pmd-edit');
    same(view.info.pages, 6, 'the number of pages as written');
    expect(!view.source.includes('/* tried on the page */'), 'the rules stay in the text');
  });

  await step('no script failed', async () => {
    await wait(300);
    expect(errors.length === 0, errors.join('; '));
  });

  return JSON.stringify(results);
}
