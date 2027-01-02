import { followThemeLayer } from './style-layer';

const theme = (css: string) => `<style data-primeng-style-id="semantic-variables">${css}</style>`;
const tableStyle = (layer: string, tag = 'p-table') => {
  const block = `@layer ${layer} {.p-datatable:where(${tag}[data-mc-table=layered]){display:block}}`;
  return `<style id="table">${block}${block}</style>`;
};
const documentWith = (head: string) => new DOMParser().parseFromString(`<head>${head}</head>`, 'text/html');

describe('followThemeLayer', () => {
  it('should use the styles outside of any layer by default', () => {
    expect(followThemeLayer(documentWith(''))).toBe('');
    expect(followThemeLayer(documentWith(theme(':root{--p-a:1}')))).toBe('');
    expect(followThemeLayer(documentWith('<style>@layer base{}</style>'))).toBe('');
  });

  it('should move the table to the layer of the theme, whatever its name is', () => {
    ['primeng', 'primeui', 'app.primeng'].forEach(layer => {
      const page = documentWith(tableStyle('primeng') + theme(` @layer ${layer}{:root{}}`));
      expect([followThemeLayer(page), followThemeLayer(page)]).toEqual(['layered', 'layered']);
      expect(page.querySelector('#table')!.outerHTML).toBe(tableStyle(layer));
    });
  });

  it('should move the paginator that is used without the table too', () => {
    const page = documentWith(tableStyle('primeng', 'mc-paginator') + theme('@layer ui{:root{}}'));
    followThemeLayer(page);
    expect(page.querySelector('#table')!.outerHTML).toBe(tableStyle('ui', 'mc-paginator'));
  });

  it('should work on the server, where lists of elements can only be read by position', () => {
    const page = documentWith(tableStyle('primeng') + theme('@layer ui{:root{}}'));
    const [table, other] = Array.from(page.head.querySelectorAll('style'));
    spyOn(page.head, 'querySelectorAll').and.returnValue({ length: 2, 0: table, 1: other } as unknown as NodeListOf<Element>);
    followThemeLayer(page);
    expect(table.outerHTML).toBe(tableStyle('ui'));
  });

  it('should leave any other stylesheet as it is', () => {
    const css = '@layer primeng{.p-datatable{color:red}}';
    const page = documentWith(`<style id="other">${css}</style>` + theme('@layer ui{:root{}}'));
    followThemeLayer(page);
    expect(page.querySelector('#other')!.textContent).toBe(css);
  });
});
