import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MCTagsComponent } from './tags.component';

@Component({
  imports: [MCTagsComponent, ReactiveFormsModule, FormsModule],
  template: `
    <label for="tags">Tags</label>
    <mc-tags class="first" inputId="tags" placeholder="Add one" [formControl]="control" />
    <mc-tags class="second" ariaLabel="Others" [(ngModel)]="others" [disabled]="disabled()" />`,
  styles: '::ng-deep .mc-tags { transition: none !important; }',
})
class TestTagsHostComponent {
  readonly control = new FormControl<unknown>(['angular', 'testing'], Validators.required);
  readonly others = signal<unknown>(['one']);
  readonly disabled = signal(false);
}

describe('MCTagsComponent', () => {
  let fixture: ComponentFixture<TestTagsHostComponent>;
  let host: TestTagsHostComponent;
  let tags: HTMLElement;
  let field: HTMLInputElement;

  const labels = (target = tags) => Array.from(target.querySelectorAll('.mc-tags-label')).map(({ textContent }) => textContent);
  const buttons = () => Array.from(tags.querySelectorAll('button'));
  const status = () => tags.querySelector('[role="status"]')!.textContent;
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const add = (text: string, init?: KeyboardEventInit) => {
    field.focus();
    field.value = text;
    return press('Enter', init);
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestTagsHostComponent);
    host = fixture.componentInstance;
    fixture.autoDetectChanges();
    await fixture.whenStable();
    tags = fixture.nativeElement.querySelector('.first');
    field = tags.querySelector('input')!;
  });

  afterEach(() => fixture.destroy());

  it('should add what is written with Enter, without the spaces around it', () => {
    const event = add('  new tag ');
    expect([host.control.value, labels()]).toEqual([['angular', 'testing', 'new tag'], ['angular', 'testing', 'new tag']]);
    expect([event.defaultPrevented, field.value, host.control.dirty, status()]).toEqual([true, '', true, 'new tag added']);
  });

  it('should not add a tag that is already there, nor send the form', () => {
    const event = add('angular');
    expect([labels(), field.value, event.defaultPrevented, host.control.dirty]).toEqual([['angular', 'testing'], 'angular', true, false]);
    expect(status()).toBe('angular is already there');
  });

  it('should leave Enter for the form when there is nothing to add, and for the system while composing a character', () => {
    expect([add(' ').defaultPrevented, add('に', { isComposing: true }).defaultPrevented]).toEqual([false, false]);
    expect(labels()).toEqual(['angular', 'testing']);
  });

  it('should remove the last one with Backspace, only when the field is empty', () => {
    field.focus();
    field.value = 'a';
    press('Backspace');
    expect(labels()).toEqual(['angular', 'testing']);
    field.value = '';
    press('Backspace');
    expect([host.control.value, status()]).toEqual([['angular'], 'testing removed']);
    press('Backspace');
    press('Backspace');
    expect([host.control.value, tags.querySelector('ul')]).toEqual([[], null]);
  });

  it('should remove each one with its button, and keep the focus', () => {
    expect(buttons().map(button => [button.type, button.getAttribute('aria-label')])).toEqual([['button', 'Remove angular'], ['button', 'Remove testing']]);
    buttons()[0].focus();
    buttons()[0].click();
    fixture.detectChanges();
    expect([host.control.value, labels(), document.activeElement]).toEqual([['testing'], ['testing'], field]);
  });

  it('should go to the buttons with the arrows, and remove from there', () => {
    add('third');
    const focused = ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowRight'].map(key => {
      press(key);
      return document.activeElement!.getAttribute('aria-label');
    });
    expect(focused).toEqual(['Remove third', 'Remove testing', 'Remove angular', 'Remove angular', 'Remove testing']);
    press('Delete');
    expect([labels(), document.activeElement]).toEqual([['angular', 'third'], field]);
    press('ArrowLeft');
    press('ArrowRight');
    expect(document.activeElement).toBe(field);

    field.value = 'text';
    expect([press('ArrowLeft').defaultPrevented, document.activeElement]).toEqual([false, field]);
  });

  it('should show the values of the form, and the placeholder when there are none', () => {
    expect(field.placeholder).toBe('');
    const shown = [[1, { label: 'Two', value: 2 }], null, 'text'].map(value => {
      host.control.setValue(value);
      fixture.detectChanges();
      return labels();
    });
    expect([shown, field.placeholder]).toEqual([[['1', 'Two'], [], []], 'Add one']);
  });

  it('should put the cursor in the field with a click anywhere, and be touched when it leaves', () => {
    tags.click();
    expect([document.activeElement, host.control.touched]).toEqual([field, false]);
    field.blur();
    expect(host.control.touched).toBeTrue();
  });

  it('should be connected to its label, or have its name', () => {
    expect([field.labels![0].textContent, fixture.nativeElement.querySelector('.second input').getAttribute('aria-label')]).toEqual(['Tags', 'Others']);
  });

  it('should be disabled by the form or the input', async () => {
    host.control.disable();
    host.disabled.set(true);
    await fixture.whenStable();
    const controls: (HTMLInputElement | HTMLButtonElement)[] = Array.from(fixture.nativeElement.querySelectorAll('input, button'));
    expect(controls.map(({ disabled }) => disabled)).toEqual([true, true, true, true, true]);
    expect(getComputedStyle(tags.querySelector('.mc-tags-tag')!).opacity).toBe('0.6');
  });

  it('should work with ngModel', async () => {
    const second: HTMLElement = fixture.nativeElement.querySelector('.second');
    expect(labels(second)).toEqual(['one']);
    second.querySelector('button')!.click();
    await fixture.whenStable();
    expect(host.others()).toEqual([]);
  });

  it('should have the colors of an error once it changes, and follow the theme', () => {
    const border = () => getComputedStyle(tags).borderTopColor;
    expect(border()).toBe('rgb(203, 213, 225)');
    ['angular', 'testing'].forEach(() => {
      buttons()[0].click();
      fixture.detectChanges();
    });
    field.blur();
    fixture.detectChanges();
    expect([border(), field.getAttribute('aria-invalid')]).toEqual(['rgb(248, 113, 113)', 'true']);
    tags.style.setProperty('--p-autocomplete-invalid-border-color', 'rgb(1, 1, 1)');
    expect(border()).toBe('rgb(1, 1, 1)');
  });

  it('should not be wider than its place with a long tag', () => {
    tags.style.width = '200px';
    add('a'.repeat(200));
    const [box, tag] = [tags, tags.querySelectorAll('.mc-tags-tag')[2]].map(target => target.getBoundingClientRect());
    expect(box.width).toBe(200);
    expect(tag.right).toBeLessThan(box.right);
  });
});
