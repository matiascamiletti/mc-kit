import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCLoadMoreButtonOdata } from './load-more-button-odata.component';
import { MCOdata } from '../../entities/mc-odata';

describe('MCLoadMoreButtonOdata', () => {
  let component: MCLoadMoreButtonOdata;
  let fixture: ComponentFixture<MCLoadMoreButtonOdata>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCLoadMoreButtonOdata]
    }).compileComponents();

    fixture = TestBed.createComponent(MCLoadMoreButtonOdata);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('initialOdata', new MCOdata());
    fixture.componentRef.setInput('label', 'Load More');
    fixture.detectChanges();
  });

  it('should create and clone initialOdata', () => {
    expect(component).toBeTruthy();
    expect(component.odata).toBeTruthy();
    expect(component.isShow()).toBeTrue();
  });

  it('should emit clickMore on onClick and update skip and isShow via setResult', () => {
    let emittedPayload: any;
    component.clickMore.subscribe((payload) => (emittedPayload = payload));

    component.onClick();
    expect(component.isLoading()).toBeTrue();
    expect(emittedPayload).toBeTruthy();

    emittedPayload.setResult({ data: [{ id: 1 }, { id: 2 }], total: 3 });
    expect(component.odata.skip).toBe(2);
    expect(component.isShow()).toBeTrue();
    expect(component.isLoading()).toBeFalse();

    emittedPayload.setResult({ data: [{ id: 3 }], total: 3 });
    expect(component.odata.skip).toBe(3);
    expect(component.isShow()).toBeFalse();
  });

  describe('button', () => {
    const button = (): HTMLButtonElement | null => fixture.nativeElement.querySelector('button');

    it('should be plain HTML and not send the form that contains it', () => {
      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect([button()?.type, button()?.textContent?.trim()]).toEqual(['button', 'Load More']);
    });

    it('should ask for more items once, show that it is loading until they arrive, and go away after the last ones', () => {
      const moreSpy = spyOn(component.clickMore, 'emit');
      const answer = (total: number): void => {
        moreSpy.calls.mostRecent().args[0].setResult({ data: [{ id: 1 }, { id: 2 }], total });
        fixture.detectChanges();
      };
      const state = (): boolean[] => [button()!.disabled, !!button()!.querySelector('svg[aria-hidden="true"]')];
      expect(state()).toEqual([false, false]);

      button()!.click();
      fixture.detectChanges();
      button()!.click();
      expect(moreSpy).toHaveBeenCalledTimes(1);
      expect(state()).toEqual([true, true]);

      answer(4);
      expect(state()).toEqual([false, false]);

      button()!.click();
      answer(4);
      expect(moreSpy).toHaveBeenCalledTimes(2);
      expect(button()).toBeNull();
    });

    it('should have its look without the theme and the Tailwind of the application', () => {
      const { backgroundColor, color, cursor, fontSize, fontWeight, height, paddingLeft } = getComputedStyle(button()!);

      expect([backgroundColor, color, cursor]).toEqual(['rgb(16, 185, 129)', 'rgb(255, 255, 255)', 'pointer']);
      expect([height, paddingLeft, fontSize, fontWeight]).toEqual(['35px', '10px', '14px', '500']);
    });

    it('should show a ring that turns, of the color of its text, while it is loading', () => {
      component.isLoading.set(true);
      fixture.detectChanges();

      const { animationName, fill, height, stroke, width } = getComputedStyle(button()!.querySelector('svg')!);
      expect([width, height, fill, stroke]).toEqual(['14px', '14px', 'none', 'rgb(255, 255, 255)']);
      expect(animationName).toContain('mc-button-turn');
      expect(getComputedStyle(button()!).opacity).toBe('0.6');
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = `
        --p-button-transition-duration: 0s; --p-button-border-radius: 3px;
        --p-button-primary-background: rgb(1, 1, 1); --p-button-primary-color: rgb(2, 2, 2);`;
      const { backgroundColor, borderRadius, color } = getComputedStyle(button()!);

      expect([backgroundColor, color, borderRadius]).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', '3px']);
    });
  });
});
