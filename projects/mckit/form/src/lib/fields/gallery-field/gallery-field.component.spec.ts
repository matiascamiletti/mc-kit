import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { of } from 'rxjs';
import { MCFile, MCUploadFileService } from '@mckit/core';
import { GalleryField, GalleryFieldComponent } from './gallery-field.component';

describe('GalleryFieldComponent', () => {
  let component: GalleryFieldComponent;
  let fixture: ComponentFixture<GalleryFieldComponent>;
  let uploadServiceSpy: jasmine.SpyObj<MCUploadFileService>;
  let group: UntypedFormGroup;

  beforeEach(async () => {
    uploadServiceSpy = jasmine.createSpyObj('MCUploadFileService', ['upload']);
    const uploadedFile: MCFile = {
      id: 10,
      name: 'photo.jpg',
      url: 'https://example.com/photo.jpg',
      size: 2048,
      mime_type: 'image/jpeg'
    };
    uploadServiceSpy.upload.and.returnValue(of(uploadedFile));

    await TestBed.configureTestingModule({
      imports: [GalleryFieldComponent],
      providers: [provideHttpClient(withXhr())]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GalleryFieldComponent);
    component = fixture.componentInstance;

    const field = GalleryField.init('gallery', uploadServiceSpy, {
      labelTitlePanel: 'Photos',
      labelAddButton: 'Upload Photo'
    });
    group = new UntypedFormGroup({
      gallery: new FormArray([])
    });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and initialize GalleryField config', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.is_array).toBeTrue();
    expect(component.field().config.fields.length).toBe(7);
  });

  it('should upload files, add to formArray, and manage primary image', () => {
    const fakeFile = new File(['content'], 'photo.jpg', { type: 'image/jpeg' });
    component.onUpload({ files: [fakeFile] });

    expect(uploadServiceSpy.upload).toHaveBeenCalledWith(fakeFile);
    expect(component.isSending()).toBeFalse();
    expect(component.formArray().length).toBe(1);
    expect(component.formArray().at(0).get('url')?.value).toBe('https://example.com/photo.jpg');

    component.onAddFile({
      id: 11,
      name: 'second.jpg',
      url: 'https://example.com/second.jpg',
      size: 1024,
      mime_type: 'image/jpeg'
    });
    expect(component.formArray().length).toBe(2);

    component.setPrimary(1);
    expect(component.isPrimary(component.formArray().at(0))).toBeFalse();
    expect(component.isPrimary(component.formArray().at(1))).toBeTrue();
  });

  it('should create FormArray on upload if control is not a FormArray', () => {
    group.setControl('gallery', new UntypedFormControl(null));
    const fakeFile = new File(['content'], 'photo.jpg', { type: 'image/jpeg' });
    component.onUpload({ files: [fakeFile] });
    expect(group.get('gallery') instanceof FormArray).toBeTrue();
    expect((group.get('gallery') as FormArray).length).toBe(1);
  });

  it('should have the text area of MC Kit for the alt text of each image, with a fixed size', () => {
    component.onAddFile({ id: 1, name: 'one', url: 'https://example.com/one.jpg', size: 1, mime_type: 'image/jpeg' });
    fixture.detectChanges();
    const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea.mc-textarea');
    const { borderTopWidth, padding, resize } = getComputedStyle(textarea);

    expect(fixture.nativeElement.querySelector('.p-textarea')).toBeNull();
    expect([borderTopWidth, padding, resize, textarea.placeholder]).toEqual(['1px', '6px 10px', 'none', 'Alt text']);

    textarea.value = 'A red chair';
    textarea.dispatchEvent(new Event('input'));
    expect(component.formArray().at(0).get('alt_text')?.value).toBe('A red chair');
  });

  describe('button that uploads images', () => {
    const image = (name: string): File => new File(['content'], name, { type: 'image/png' });
    const text = new File(['content'], 'notes.txt', { type: 'text/plain' });
    const input = (): HTMLInputElement => fixture.nativeElement.querySelector('input[type="file"]');
    const button = (): HTMLButtonElement => fixture.nativeElement.querySelector('button.mc-button-text-primary');
    const errors = (): (string | undefined)[] => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('mc-message')).map((message) => message.textContent?.trim());
    const uploaded = (): string[] => uploadServiceSpy.upload.calls.allArgs().map(([file]) => file.name);

    const choose = (...files: File[]): void => {
      const transfer = new DataTransfer();
      files.forEach((file) => transfer.items.add(file));
      input().files = transfer.files;
      input().dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };

    it('should be plain HTML, with its text, and not send the form that contains it', () => {
      expect(fixture.nativeElement.querySelector('p-fileupload')).toBeNull();
      expect([button().type, button().textContent?.trim()]).toEqual(['button', 'Upload Photo']);
      expect(button().querySelector('.pi-plus')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('should say `Choose` without a text', () => {
      fixture.componentRef.setInput('field', GalleryField.init('gallery', uploadServiceSpy));
      fixture.detectChanges();

      expect(button().textContent?.trim()).toBe('Choose');
    });

    it('should not be there when images can not be added', () => {
      fixture.componentRef.setInput('field', GalleryField.init('gallery', uploadServiceSpy, { allow_add: false }));
      fixture.detectChanges();

      expect([button(), input()]).toEqual([null, null] as never);
    });

    it('should open the files of the device, only with images and with more than one', () => {
      const open = spyOn(input(), 'click');
      button().click();

      expect(open).toHaveBeenCalledTimes(1);
      expect([input().accept, input().multiple, getComputedStyle(input()).display]).toEqual(['image/*', true, 'none']);
    });

    it('should upload all the chosen images, in order', () => {
      choose(image('one.png'), image('two.png'));

      expect(uploaded()).toEqual(['one.png', 'two.png']);
      expect(component.formArray().length).toBe(2);
    });

    it('should let the user choose the same image again', () => {
      choose(image('one.png'));
      expect([input().value, input().files?.length]).toEqual(['', 0]);

      choose(image('one.png'));
      expect(uploaded()).toEqual(['one.png', 'one.png']);
    });

    it('should not upload the files that are not images, and say which ones until the next choice', () => {
      choose(text);
      expect([uploaded(), errors(), component.isSending()]).toEqual([[], ['notes.txt: Invalid file type, allowed file types: image/*.'], false]);

      choose(image('one.png'), text, image('two.png'));
      expect([uploaded(), errors().length]).toEqual([['one.png', 'two.png'], 1]);

      choose(image('three.png'));
      expect(component.invalidFiles()).toEqual([]);
    });

    it('should be small, with its look without the theme and the Tailwind of the application', () => {
      const { backgroundColor, color, fontSize, padding } = getComputedStyle(button());

      expect([backgroundColor, color, fontSize, padding]).toEqual(['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)', '12px', '4px 8px']);
      expect(getComputedStyle(button().querySelector('.pi')!).fontSize).toBe('14px');
    });

    it('should not cut its text when there is no room, also without the Tailwind of the application', () => {
      button().parentElement!.style.cssText = 'display: flex; width: 10px';

      expect(button().scrollWidth).toBe(button().clientWidth);
      expect(button().clientWidth).toBeGreaterThan(10);
    });
  });

  describe('buttons of an image', () => {
    const buttons = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('button.mc-button-icon-only'));
    const names = (): (string | null)[] => buttons().map((button) => button.getAttribute('aria-label'));
    const icons = (): (string | undefined)[] => buttons().map((button) => button.querySelector('.pi')?.className.match(/pi-\S+/)?.[0]);
    const urls = (): string[] => component.formArray().controls.map((row) => row.get('url')?.value);

    beforeEach(() => {
      ['one', 'two', 'three'].forEach((name, id) => component.onAddFile({ id, name, url: `https://example.com/${name}.jpg`, size: 1, mime_type: 'image/jpeg' }));
      component.setPrimary(0);
      fixture.detectChanges();
    });

    it('should be plain HTML, each one with its name, and not send the form that contains them', () => {
      const ofTheOthers = ['Set as primary image', 'Remove image'];

      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect(names()).toEqual(['Primary image', 'Remove image', ...ofTheOthers, ...ofTheOthers]);
      expect(icons()).toEqual(['pi-star-fill', 'pi-trash', 'pi-star', 'pi-trash', 'pi-star', 'pi-trash']);
      expect(buttons().every((button) => button.type === 'button' && button.querySelector('.pi')?.getAttribute('aria-hidden') === 'true')).toBeTrue();
    });

    it('should make its image the primary one, and show it with a full star', () => {
      expect(icons().filter((icon) => icon?.startsWith('pi-star'))).toEqual(['pi-star-fill', 'pi-star', 'pi-star']);

      buttons()[4].click();
      fixture.detectChanges();

      expect(component.formArray().controls.map((row) => component.isPrimary(row))).toEqual([false, false, true]);
      expect(names().filter((name) => name?.includes('rimary'))).toEqual(['Set as primary image', 'Set as primary image', 'Primary image']);
      expect(icons().filter((icon) => icon?.startsWith('pi-star'))).toEqual(['pi-star', 'pi-star', 'pi-star-fill']);
    });

    it('should remove its image', () => {
      buttons()[3].click();
      fixture.detectChanges();

      expect(urls()).toEqual(['https://example.com/one.jpg', 'https://example.com/three.jpg']);
      expect(buttons().length).toBe(4);
    });

    it('should keep their width when their row is too narrow, also without the Tailwind of the application', () => {
      buttons()[0].parentElement!.style.cssText = 'display: flex; width: 10px';

      expect(buttons().slice(0, 2).map((button) => getComputedStyle(button).width)).toEqual(['28px', '28px']);
    });

    it('should be small, with their look without the theme and the Tailwind of the application', () => {
      const look = (button: HTMLButtonElement): string[] => {
        const { backgroundColor, color, height, width } = getComputedStyle(button);
        return [backgroundColor, color, width, height, getComputedStyle(button.querySelector('.pi')!).fontSize];
      };

      expect(buttons().slice(0, 3).map(look)).toEqual([
        ['rgba(0, 0, 0, 0)', 'rgb(249, 115, 22)', '28px', '28px', '12px'],
        ['rgba(0, 0, 0, 0)', 'rgb(239, 68, 68)', '28px', '28px', '12px'],
        ['rgba(0, 0, 0, 0)', 'rgb(100, 116, 139)', '28px', '28px', '12px']
      ]);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = `
        --p-button-transition-duration: 0s; --p-button-text-warn-color: rgb(1, 1, 1); --p-button-text-danger-color: rgb(2, 2, 2);
        --p-button-text-secondary-color: rgb(3, 3, 3); --p-button-sm-icon-only-width: 30px;`;

      expect(buttons().slice(0, 3).map((button) => [getComputedStyle(button).color, getComputedStyle(button).width]))
        .toEqual([['rgb(1, 1, 1)', '30px'], ['rgb(2, 2, 2)', '30px'], ['rgb(3, 3, 3)', '30px']]);
    });
  });
});
