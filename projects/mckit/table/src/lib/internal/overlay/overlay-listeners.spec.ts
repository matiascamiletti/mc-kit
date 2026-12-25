import { listenOverlayClose } from './overlay-listeners';

describe('listenOverlayClose', () => {
  let container: HTMLElement;
  let host: HTMLElement;
  let close: jasmine.Spy;
  let stop: () => void;
  let now: number;

  const scroll = (target: EventTarget) => target.dispatchEvent(new Event('scroll'));

  beforeEach(() => {
    now = 1000;
    spyOn(performance, 'now').and.callFake(() => now);
    container = document.body.appendChild(document.createElement('div'));
    host = container.appendChild(document.createElement('div'));
    close = jasmine.createSpy('close');
    stop = listenOverlayClose(host, close);
  });

  afterEach(() => {
    stop();
    container.remove();
  });

  it('should close with the clicks outside of the host', () => {
    host.click();
    expect(close).not.toHaveBeenCalled();
    container.click();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('should close when what contains the host is scrolled, except for the page', () => {
    now += 300;
    const other = container.appendChild(document.createElement('div'));
    [other, document].forEach(scroll);
    expect(close).not.toHaveBeenCalled();
    scroll(container);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('should ignore the scroll that was still going on when the list opened', () => {
    scroll(container);
    now += 299;
    scroll(container);
    expect(close).not.toHaveBeenCalled();
    now += 1;
    scroll(container);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('should stop listening', () => {
    stop();
    now += 300;
    scroll(container);
    container.click();
    expect(close).not.toHaveBeenCalled();
  });
});
