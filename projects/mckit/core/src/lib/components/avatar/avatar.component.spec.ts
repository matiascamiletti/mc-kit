import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCComponent } from '../../entities/mc-component';
import { PrintComponent } from '../print/print.component';
import { AvatarComponent, MCAvatar } from './avatar.component';

@Component({ imports: [PrintComponent], template: '<mc-print [component]="avatar" />', changeDetection: ChangeDetectionStrategy.Eager })
class Page {
  avatar!: MCComponent;
}

@Component({ imports: [AvatarComponent], template: '<mc-avatar class="outside" styleClass="inside" [label]="label()" [image]="image()" /><mc-avatar label="XL" size="xlarge" shape="circle" /><i></i>' })
class TagPage {
  readonly label = signal<string | null | undefined>('MC');
  readonly image = signal<string | null | undefined>(undefined);
}

/** An image that is not square. */
const photo = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='100'/%3E";

describe('AvatarComponent', () => {
  let page: ComponentFixture<Page>;
  let element: HTMLElement;

  /** Shows an avatar like the applications do, and returns its box, if there is one. */
  const show = (avatar: MCComponent): HTMLElement => {
    page = TestBed.createComponent(Page);
    page.componentInstance.avatar = avatar;
    page.detectChanges();
    element = page.nativeElement.querySelector('mc-avatar');
    return element.firstElementChild as HTMLElement;
  };

  it('should show its label in a box', () => {
    const box = show(new MCAvatar({ label: 'MC' }));
    expect(element.children.length).toBe(1);
    expect(box.textContent).toBe('MC');
    expect(Array.from(box.children, ({ tagName }) => tagName)).toEqual(['SPAN']);
  });

  it('should be an empty box when there is no label', () => {
    [new MCAvatar({}), new MCAvatar({ label: '' })].map(show).forEach(box => {
      expect(box).toBeTruthy();
      expect(box.childElementCount).toBe(0);
      expect(box.textContent).toBe('');
    });
  });

  it('should show its image instead of its label, which is then the alternative text', () => {
    const box = show(new MCAvatar({ label: 'MC', image: photo }));
    expect(Array.from(box.children, ({ tagName }) => tagName)).toEqual(['IMG']);
    expect(box.firstElementChild!.getAttribute('src')).toBe(photo);
    expect(box.firstElementChild!.getAttribute('alt')).toBe('MC');
    expect(box.textContent!.trim()).toBe('');
  });

  it('should have an empty alternative text without a label, so that nobody hears the address of the image', () => {
    const box = show(new MCAvatar({ image: photo }));
    expect(box.querySelector('img')!.getAttribute('alt')).toBe('');
  });

  it('should show its label while there is no image', () => {
    const avatar = new MCAvatar({ label: 'MC', image: '' });
    const box = show(avatar);
    expect(box.innerHTML).toContain('<span>MC</span>');

    avatar.config = { ...avatar.config, image: photo };
    page.detectChanges();
    expect(box.querySelector('span')).toBeNull();
    expect(box.querySelector('img')).not.toBeNull();

    avatar.config = { ...avatar.config, image: null };
    page.detectChanges();
    expect(box.querySelector('img')).toBeNull();
    expect(box.textContent).toContain('MC');
  });

  it('should have the classes that the application gives it, also when they change', () => {
    const avatar = new MCAvatar({ label: 'MC', class: 'my-avatar another' });
    const box = show(avatar);
    expect(box).toHaveClass('my-avatar');
    expect(box).toHaveClass('another');

    avatar.config = { ...avatar.config, label: 'AB', class: undefined };
    page.detectChanges();
    expect(box.textContent).toBe('AB');
    expect(box.className).not.toMatch(/my-avatar|another|undefined/);
  });

  it('should set default config values in MCAvatar', () => {
    const mcAvatar = new MCAvatar({ label: 'AB' });
    expect(mcAvatar.component).toBe(AvatarComponent);
    expect(mcAvatar.config).toEqual({
      label: 'AB',
      image: undefined,
      size: 'large',
      shape: 'square',
      class: '',
    });
  });

  it('should set custom config values in MCAvatar', () => {
    const mcAvatar = new MCAvatar({
      label: 'XY',
      image: 'img.png',
      size: 'xlarge',
      shape: 'circle',
      class: 'custom-class',
    });
    expect(mcAvatar.config).toEqual({
      label: 'XY',
      image: 'img.png',
      size: 'xlarge',
      shape: 'circle',
      class: 'custom-class',
    });
  });

  describe('look', () => {
    let appStyles: HTMLStyleElement;

    const styles = (target: Element, ...names: string[]) => names.map(name => getComputedStyle(target).getPropertyValue(name));

    beforeEach(() => {
      // The styles of an application come before those of the components.
      appStyles = document.createElement('style');
      document.head.prepend(appStyles);
    });

    afterEach(() => appStyles.remove());

    it('should have the size and the shape that it is asked for', () => {
      const look = (config: object) => {
        const avatar = new MCAvatar({ label: 'MC' });
        avatar.config = { ...avatar.config, ...config };
        return styles(show(avatar), 'width', 'height', 'font-size', 'line-height', 'border-radius');
      };
      expect(look({})).toEqual(['42px', '42px', '20px', '30px', '6px']);
      expect(look({ size: 'large', shape: 'circle' })).toEqual(['42px', '42px', '20px', '30px', '50%']);
      expect(look({ size: 'xlarge', shape: 'square' })).toEqual(['56px', '56px', '28px', '42px', '6px']);
      expect(look({ size: 'normal', shape: 'circle' })).toEqual(['28px', '28px', '14px', '21px', '50%']);
      expect(look({ size: undefined, shape: undefined })).toEqual(['28px', '28px', '14px', '21px', '6px']);
    });

    it('should have its label in the middle, and be in the line of the text around it', () => {
      const box = show(new MCAvatar({ label: 'MC' }));
      const [outside, inside] = [box, box.firstElementChild!].map(target => target.getBoundingClientRect());
      expect(Math.min(inside.left - outside.left, inside.top - outside.top)).toBeGreaterThan(1);
      expect(inside.left - outside.left).toBeCloseTo(outside.right - inside.right, 1);
      expect(inside.top - outside.top).toBeCloseTo(outside.bottom - inside.bottom, 1);
      expect(styles(box, 'display')).toEqual(['inline-flex']);
    });

    it('should be the same in every application, whatever its styles are', () => {
      const box = show(new MCAvatar({ label: 'MC' }));
      page.nativeElement.style.cssText = 'font: italic 700 30px/3 monospace; color: rgb(9, 9, 9)';
      expect(styles(box, 'background-color', 'color')).toEqual(['rgb(226, 232, 240)', 'rgb(51, 65, 85)']);
      expect(styles(box, 'font-size', 'font-weight', 'line-height', 'font-family')).toEqual(['20px', '400', '30px', 'monospace']);

      page.nativeElement.style.colorScheme = 'dark';
      expect(styles(box, 'background-color', 'color')).toEqual(['rgb(63, 63, 70)', 'rgb(255, 255, 255)']);
    });

    it('should follow the theme of the application, in general and just for the avatar', () => {
      const box = show(new MCAvatar({ label: 'MC' }));
      const theme = (variables: Record<string, string>) => Object.entries(variables).forEach(([name, value]) => page.nativeElement.style.setProperty(name, value));
      const look = () => styles(box, 'background-color', 'color', 'border-radius', 'font-weight');
      theme({ '--p-content-border-color': 'rgb(1, 2, 3)', '--p-content-color': 'rgb(4, 5, 6)', '--p-content-border-radius': '7px', '--p-typography-font-weight': '500', '--p-typography-line-height': '2' });
      expect([...look(), ...styles(box, 'line-height')]).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)', '7px', '500', '40px']);

      theme({ '--p-avatar-background': 'rgb(7, 8, 9)', '--p-avatar-color': 'rgb(10, 11, 12)', '--p-avatar-border-radius': '13px', '--p-avatar-font-weight': '600' });
      expect(look()).toEqual(['rgb(7, 8, 9)', 'rgb(10, 11, 12)', '13px', '600']);

      const gradient = 'linear-gradient(rgb(1, 2, 3), rgb(4, 5, 6))';
      theme({ '--p-avatar-background': gradient });
      expect(styles(box, 'background-image')).toEqual([gradient]);
    });

    it('should have the sizes of the theme of the application', () => {
      const look = (theme: string) => [undefined, 'large', 'xlarge'].map(size => {
        const avatar = new MCAvatar({ label: 'MC' });
        avatar.config = { ...avatar.config, size };
        const box = show(avatar);
        page.nativeElement.style.cssText = theme;
        return styles(box, 'width', 'height', 'font-size');
      });
      expect(look('--p-typography-font-size: 9px')).toEqual([['28px', '28px', '9px'], ['42px', '42px', '20px'], ['56px', '56px', '28px']]);
      expect(look(`--p-avatar-width: 10px; --p-avatar-font-size: 11px; --p-avatar-lg-width: 20px; --p-avatar-lg-font-size: 21px;
        --p-avatar-xl-width: 30px; --p-avatar-xl-font-size: 31px`)).toEqual([['10px', '10px', '11px'], ['20px', '20px', '21px'], ['30px', '30px', '31px']]);
    });

    it('should have its image all over the box, with the same shape and nothing behind', () => {
      const look = (config: object) => {
        const box = show(new MCAvatar({ image: photo, ...config }));
        page.nativeElement.style.setProperty('--p-avatar-background', 'red');
        return [...styles(box, 'width', 'height', 'background-color'), ...styles(box.querySelector('img')!, 'width', 'height', 'border-radius')];
      };
      expect(look({ shape: 'circle' })).toEqual(['42px', '42px', 'rgba(0, 0, 0, 0)', '42px', '42px', '50%']);
      expect(look({ size: 'xlarge' })).toEqual(['56px', '56px', 'rgba(0, 0, 0, 0)', '56px', '56px', '6px']);

      appStyles.append('mc-avatar .my-avatar { border-radius: 9px } .my-avatar { background: red }');
      expect(look({ class: 'my-avatar' })).toEqual(['42px', '42px', 'rgba(0, 0, 0, 0)', '42px', '42px', '9px']);
    });

    it('should crop an image that is not square instead of stretching it', () => {
      const box = show(new MCAvatar({ image: photo }));
      expect(styles(box.querySelector('img')!, 'object-fit')).toEqual(['cover']);
    });

    it('should take the same place with an image as with a label', () => {
      const place = (config: object) => {
        const box = show(new MCAvatar({ label: 'MC', ...config })).getBoundingClientRect();
        const around = page.nativeElement.getBoundingClientRect();
        return [box.top - around.top, around.height];
      };
      expect(place({ image: photo })).toEqual(place({}));
    });

    it('should let the application change it with a selector like `mc-avatar .my-avatar`, but not by accident', () => {
      const box = show(new MCAvatar({ label: 'MC', class: 'my-avatar' }));
      page.nativeElement.style.cssText = 'font-family: serif; font-feature-settings: normal';
      appStyles.append(`
        div, .my-avatar { background: red; display: block; font: 900 9px monospace; font-feature-settings: "tnum" }
        mc-avatar .my-avatar { border-radius: 9px; width: 100px }
        mc-avatar span { color: rgb(1, 2, 3) }`);
      expect(styles(box, 'background-color', 'display', 'font-size', 'font-weight')).toEqual(['rgb(226, 232, 240)', 'inline-flex', '20px', '400']);
      expect(styles(box, 'font-family', 'font-feature-settings')).toEqual(['serif', 'normal']);
      expect(styles(box, 'border-radius', 'width', 'color')).toEqual(['9px', '100px', 'rgb(51, 65, 85)']);
      expect(styles(box.firstElementChild!, 'color')).toEqual(['rgb(1, 2, 3)']);
    });

    it('should keep its styles for itself', () => {
      const box = show(new MCAvatar({ label: 'MC' }));
      const copy = page.nativeElement.appendChild(box.cloneNode(true)) as HTMLElement;
      expect(styles(copy, 'display', 'background-color', 'border-radius')).toEqual(['block', 'rgba(0, 0, 0, 0)', '0px']);
    });
  });

  describe('as a tag', () => {
    let tags: ComponentFixture<TagPage>;
    let tag: HTMLElement;
    let box: HTMLElement;

    const rect = (target: Element) => target.getBoundingClientRect().toJSON();
    const styles = (target: Element, ...names: string[]) => names.map(name => getComputedStyle(target).getPropertyValue(name));

    beforeEach(() => {
      tags = TestBed.createComponent(TagPage);
      tags.detectChanges();
      tag = tags.nativeElement.querySelector('mc-avatar');
      box = tag.firstElementChild as HTMLElement;
    });

    it('should take the same options as MCAvatar', () => {
      expect(tag.textContent).toBe('MC');
      expect(styles(box, 'width', 'border-radius', 'background-color')).toEqual(['42px', '6px', 'rgb(226, 232, 240)']);
      expect(styles(tag.nextElementSibling!.firstElementChild!, 'width', 'border-radius')).toEqual(['56px', '50%']);

      tags.componentInstance.image.set(photo);
      tags.componentInstance.label.set('AB');
      tags.detectChanges();
      expect(box.querySelector('img')!.getAttribute('src')).toBe(photo);
      expect(box.querySelector('img')!.getAttribute('alt')).toBe('AB');

      tags.componentInstance.image.set(null);
      tags.detectChanges();
      expect(tag.textContent).toBe('AB');
    });

    it('should have the classes of `styleClass` in the box, and the ones of `class` around it', () => {
      expect(box).toHaveClass('inside');
      expect(box).not.toHaveClass('outside');
      expect(tag).toHaveClass('outside');
      expect(tag).not.toHaveClass('inside');
    });

    it('should be where its box is, so that a menu can open next to it', () => {
      expect(rect(tag)).toEqual(rect(box));
    });

    it('should not stretch nor shrink next to other elements', () => {
      tags.nativeElement.style.cssText = 'display: flex; align-items: center; width: 120px; font-size: 40px; line-height: 3';
      tags.nativeElement.querySelector('i').textContent = 'A long name next to it';
      expect(rect(tag)).toEqual(rect(box));
      expect(styles(box, 'width', 'height')).toEqual(['42px', '42px']);
    });

    it('should let the classes of the application hide it', () => {
      const style = document.head.appendChild(document.createElement('style'));
      style.textContent = '@layer utilities { .outside { display: none } }';
      expect(styles(tag, 'display')).toEqual(['none']);
      style.remove();
      expect(styles(tag, 'display')).toEqual(['inline-flex']);
    });
  });
});
