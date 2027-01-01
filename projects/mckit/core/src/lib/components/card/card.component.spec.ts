import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCCardComponent } from './card.component';

@Component({
  imports: [MCCardComponent],
  template: '<mc-card [header]="header()" [subheader]="subheader()"><p style="margin: 0">Content</p></mc-card>',
})
class TestCardHostComponent {
  readonly header = signal<string | undefined>(undefined);
  readonly subheader = signal<string | undefined>(undefined);
}

describe('MCCardComponent', () => {
  let fixture: ComponentFixture<TestCardHostComponent>;

  const find = (selector: string) => (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
  const style = (selector: string) => getComputedStyle(find(selector)!);

  beforeEach(() => {
    fixture = TestBed.createComponent(TestCardHostComponent);
    fixture.detectChanges();
  });

  it('should show only its content when it has no title or subtitle', () => {
    expect(find('.mc-card-content')?.textContent).toBe('Content');
    expect(find('.mc-card-body')?.children.length).toBe(1);
  });

  it('should show the title and the subtitle above its content', () => {
    fixture.componentInstance.header.set('Title');
    fixture.componentInstance.subheader.set('Subtitle');
    fixture.detectChanges();

    expect(Array.from(find('.mc-card-body')!.children, part => part.textContent)).toEqual(['Title', 'Subtitle', 'Content']);
    expect(find('.mc-card-title')!.getBoundingClientRect().bottom + 8).toBeCloseTo(find('.mc-card-subtitle')!.getBoundingClientRect().top, 1);
  });

  it('should have its look in light and dark mode without the theme of the application', () => {
    fixture.componentInstance.header.set('Title');
    fixture.componentInstance.subheader.set('Subtitle');
    fixture.detectChanges();
    const colors = () => [style('.mc-card').backgroundColor, style('.mc-card').color, style('.mc-card-subtitle').color];

    fixture.nativeElement.style.colorScheme = 'light';
    expect(colors()).toEqual(['rgb(255, 255, 255)', 'rgb(51, 65, 85)', 'rgb(100, 116, 139)']);

    fixture.nativeElement.style.colorScheme = 'dark';
    expect(colors()).toEqual(['rgb(24, 24, 27)', 'rgb(255, 255, 255)', 'rgb(161, 161, 170)']);

    expect([style('.mc-card').borderRadius, style('.mc-card-body').padding]).toEqual(['12px', '18px']);
    expect([style('.mc-card-title').fontSize, style('.mc-card-title').fontWeight]).toEqual(['18px', '500']);
    expect([style('.mc-card-subtitle').fontSize, style('.mc-card-subtitle').fontWeight]).toEqual(['16px', '400']);
    expect(style('.mc-card').boxShadow).not.toBe('none');
  });

  it('should follow the theme of the application', () => {
    fixture.nativeElement.style.cssText = `
      --p-content-background: rgb(1, 1, 1); --p-content-color: rgb(2, 2, 2); --p-border-radius-xl: 3px;
      --p-card-body-padding: 4px;`;
    const look = () => [style('.mc-card').backgroundColor, style('.mc-card').color, style('.mc-card').borderRadius, style('.mc-card-body').padding];
    expect(look()).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', '3px', '4px']);

    fixture.nativeElement.style.cssText += '--p-card-background: rgb(5, 5, 5); --p-card-border-radius: 6px;';
    expect(look()).toEqual(['rgb(5, 5, 5)', 'rgb(2, 2, 2)', '6px', '4px']);
  });

  it('should let the CSS of the application change it', () => {
    fixture.nativeElement.classList.add('my-page');
    const css = document.head.appendChild(document.createElement('style'));
    css.textContent = '.my-page .mc-card { border-radius: 20px; }';
    const { borderRadius } = style('.mc-card');
    css.remove();

    expect(borderRadius).toBe('20px');
  });
});
