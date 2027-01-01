import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';

import { DarkModeButtonComponent } from './dark-mode-button.component';

describe('DarkModeButtonComponent', () => {
  let component: DarkModeButtonComponent;
  let fixture: ComponentFixture<DarkModeButtonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DarkModeButtonComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DarkModeButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should turn the dark mode on and off, and change its icon', fakeAsync(() => {
    const html = document.documentElement;
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Toggle dark mode"]');
    const click = (): [boolean, string] => {
      button.click();
      tick(300);
      fixture.detectChanges();
      return [html.classList.contains('dark'), button.querySelector('.pi')!.className];
    };
    html.classList.remove('dark');

    expect(click()).toEqual([true, 'mc-button-icon pi pi-moon']);
    expect(click()).toEqual([false, 'mc-button-icon pi pi-sun']);
  }));
});
