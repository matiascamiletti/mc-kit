import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MCContainerPageComponent } from './container-page.component';
import { MCRightHeaderPageTemplateDirective } from '../../directives/mc-right-header-page-template.directive';

@Component({
  standalone: true,
  imports: [MCContainerPageComponent, MCRightHeaderPageTemplateDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <mc-container-page [title]="'Dashboard'" [subtitle]="'Overview'">
      <ng-template mcRightHeaderPageTemplate>
        <button class="custom-header-btn">Action</button>
      </ng-template>
      <div class="projected-body">Body Content</div>
    </mc-container-page>
  `
})
class TestHostComponent {}

describe('MCContainerPageComponent', () => {
  let component: MCContainerPageComponent;
  let fixture: ComponentFixture<MCContainerPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCContainerPageComponent, TestHostComponent],
      providers: [provideRouter([])]
    })
      .compileComponents();

    fixture = TestBed.createComponent(MCContainerPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle isShowMoreOptions when toggleMoreOptions is called', () => {
    expect(component.isShowMoreOptions()).toBeFalse();
    component.toggleMoreOptions();
    expect(component.isShowMoreOptions()).toBeTrue();
    component.toggleMoreOptions();
    expect(component.isShowMoreOptions()).toBeFalse();
  });

  it('should render rightHeaderTemplate and projected content in host', () => {
    const hostFixture = TestBed.createComponent(TestHostComponent);
    hostFixture.detectChanges();

    const headerBtn = hostFixture.nativeElement.querySelector('.custom-header-btn');
    const bodyContent = hostFixture.nativeElement.querySelector('.projected-body');
    expect(headerBtn).toBeTruthy();
    expect(headerBtn.textContent).toBe('Action');
    expect(bodyContent).toBeTruthy();
    expect(bodyContent.textContent).toBe('Body Content');
  });

  describe('button of small screens', () => {
    const buttonOf = (page: HTMLElement) =>
      Array.from(page.querySelectorAll('button')).find(({ textContent }) => textContent?.trim() === 'More options');

    it('should show the actions of the page in its place when the user clicks on it', () => {
      const hostFixture = TestBed.createComponent(TestHostComponent);
      const page: HTMLElement = hostFixture.nativeElement;
      hostFixture.detectChanges();
      const actions = page.querySelector('.custom-header-btn')!.parentElement;
      expect(actions).toHaveClass('hidden');

      buttonOf(page)!.click();
      hostFixture.detectChanges();
      expect(buttonOf(page)).toBeUndefined();
      expect(actions).not.toHaveClass('hidden');
    });

    it('should not be there when it is turned off, and then the actions of the page are always shown', () => {
      fixture.componentRef.setInput('hasMoreOptions', false);
      fixture.detectChanges();
      expect(buttonOf(fixture.nativeElement)).toBeUndefined();
      expect(fixture.nativeElement.querySelector('.mc-page-heading-actions').lastElementChild).not.toHaveClass('hidden');
    });

    it('should not submit the form that contains it', () => {
      expect(buttonOf(fixture.nativeElement)!.type).toBe('button');
    });

    it('should look like a link, even without the styles of the application', () => {
      fixture.nativeElement.style.cssText = 'font-family: monospace; font-feature-settings: "tnum"';
      const button = buttonOf(fixture.nativeElement)!;
      const { color, cursor, backgroundColor, borderTopColor, padding, borderTopLeftRadius, fontFamily, fontFeatureSettings, fontSize, fontWeight } = getComputedStyle(button);
      expect([color, cursor]).toEqual(['rgb(16, 185, 129)', 'pointer']);
      expect([backgroundColor, borderTopColor]).toEqual(['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)']);
      expect([padding, borderTopLeftRadius]).toEqual(['6px 10px', '6px']);
      expect([fontFamily, fontFeatureSettings, fontSize, fontWeight]).toEqual(['monospace', '"tnum"', '14px', '500']);
    });

    it('should show that it has the focus of the keyboard', () => {
      fixture.nativeElement.style.setProperty('--p-button-transition-duration', '0s');
      const button = buttonOf(fixture.nativeElement)!;
      button.focus({ focusVisible: true });
      const { outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(button);
      expect([outlineStyle, outlineWidth, outlineOffset, outlineColor]).toEqual(['solid', '1px', '2px', 'rgb(16, 185, 129)']);
    });

    it('should have the shared styles of the buttons, so the rule of the README for the Material presets shows its focus too', () => {
      const rule = document.head.appendChild(document.createElement('style'));
      rule.textContent = 'button.mc-button:focus-visible { background: var(--mc-button-active-background, color-mix(in srgb, var(--p-primary-color), transparent 84%)); border-color: var(--mc-button-focus-border-color, var(--mc-button-active-border-color, var(--mc-button-border-color, transparent))); }';
      fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s; --p-primary-color: rgb(16, 185, 129)';
      const more = buttonOf(fixture.nativeElement)!;
      more.focus({ focusVisible: true });
      const { backgroundColor } = getComputedStyle(more);
      rule.remove();

      expect(more.className).toBe('mc-button mc-button-link w-full');
      expect(backgroundColor).toMatch(/ \/ 0\.16\)$/);
    });

    it('should follow the theme of the application', () => {
      const color = () => getComputedStyle(buttonOf(fixture.nativeElement)!).color;
      fixture.nativeElement.style.setProperty('--p-button-transition-duration', '0s');
      fixture.nativeElement.style.setProperty('--p-primary-color', 'rgb(1, 2, 3)');
      expect(color()).toBe('rgb(1, 2, 3)');

      fixture.nativeElement.style.setProperty('--p-button-link-color', 'rgb(4, 5, 6)');
      expect(color()).toBe('rgb(4, 5, 6)');
    });

    it('should not be reached by the classes that an application has for its own things', () => {
      const style = document.createElement('style');
      style.textContent = '.rounded-link, .px-link-x, .py-link-y, .font-inherit, .text-link-size, .font-link, .text-link { visibility: hidden }';
      fixture.nativeElement.append(style);
      expect(getComputedStyle(buttonOf(fixture.nativeElement)!).visibility).toBe('visible');
    });

    it('should leave the layout of the page to the Tailwind of the application', () => {
      const button = buttonOf(fixture.nativeElement)!;
      const container = button.parentElement!;
      const content: HTMLElement = fixture.nativeElement.querySelector('.content-page');
      expect(getComputedStyle(content).paddingLeft).toBe('0px');
      expect(getComputedStyle(container).display).toBe('block');
      expect(button.offsetWidth).toBeLessThan(container.offsetWidth);

      const tailwind = document.createElement('style');
      tailwind.textContent = '.w-full { width: 100% } .pl-4 { padding-left: 1rem } .md\\:hidden { display: none }';
      fixture.nativeElement.append(tailwind);
      expect(getComputedStyle(content).paddingLeft).toBe('16px');
      expect(getComputedStyle(container).display).toBe('none');
      expect(getComputedStyle(button).width).toBe('100%');
    });
  });
});
