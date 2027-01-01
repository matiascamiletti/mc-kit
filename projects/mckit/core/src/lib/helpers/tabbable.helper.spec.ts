import { tabbableElements } from './tabbable.helper';

describe('tabbableElements', () => {
  let root: HTMLElement;

  beforeEach(() => { root = document.body.appendChild(document.createElement('div')); });
  afterEach(() => root.remove());

  it('should only have what the Tab key can reach', () => {
    root.innerHTML = `
      <button id="1"></button><a href="#" id="2"></a><div tabindex="0" id="3"></div><input id="4">
      <a></a><button disabled></button><button tabindex="-1"></button><input type="hidden">
      <fieldset disabled><input></fieldset><div inert><button></button></div>
      <div style="display: none"><button></button></div><button style="visibility: hidden"></button>`;
    expect(tabbableElements(root).map(element => element.id)).toEqual(['1', '2', '3', '4']);
  });
});
