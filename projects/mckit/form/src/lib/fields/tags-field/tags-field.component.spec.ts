import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TagsField, TagsFieldComponent } from './tags-field.component';

describe('TagsFieldComponent', () => {
  let component: TagsFieldComponent;
  let fixture: ComponentFixture<TagsFieldComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TagsFieldComponent],
      providers: [provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TagsFieldComponent);
    component = fixture.componentInstance;

    const field = TagsField.init('keywords');
    const control = new UntypedFormControl(['angular', 'testing']);
    const group = new UntypedFormGroup({ keywords: control });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and bind TagsField', () => {
    expect(component).toBeTruthy();
    expect(component.field().key).toBe('keywords');
  });

  it('should show the tags, and give the form the ones that the user adds and removes', () => {
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('input#keywords')!;
    const labels = () => Array.from(element.querySelectorAll('.mc-tags-label')).map((label) => label.textContent);
    expect(labels()).toEqual(['angular', 'testing']);

    input.value = 'forms';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    element.querySelector<HTMLButtonElement>('button[aria-label="Remove angular"]')!.click();
    fixture.detectChanges();
    expect([component.control()?.value, labels()]).toEqual([['testing', 'forms'], ['testing', 'forms']]);
  });
});
