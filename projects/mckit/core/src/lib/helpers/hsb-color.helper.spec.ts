import { hexToHsb, hsbToHex } from './hsb-color.helper';

describe('hsb-color.helper', () => {
  it('should read a color', () => {
    expect(hexToHsb('#ff0000')).toEqual({ hue: 0, saturation: 100, brightness: 100 });
    expect(hexToHsb('#00ff00')).toEqual({ hue: 120, saturation: 100, brightness: 100 });
    expect(hexToHsb('#0000ff')).toEqual({ hue: 240, saturation: 100, brightness: 100 });
    expect(hexToHsb('#ff00ff').hue).toBe(300);
    expect(hexToHsb('#ffffff')).toEqual({ hue: 0, saturation: 0, brightness: 100 });
  });

  it('should read it without the #, in upper case and with 3 digits', () => {
    const color = hexToHsb('#33aa99');
    expect(hexToHsb('33aa99')).toEqual(color);
    expect(hexToHsb(' #33AA99 ')).toEqual(color);
    expect(hexToHsb('#3a9')).toEqual(color);
  });

  it('should take as black what is not a color', () => {
    for (const value of ['red', '#12', '#12345g', '', 5, {}, null, undefined]) expect(hsbToHex(hexToHsb(value))).toBe('#000000');
  });

  it('should give back the same color', () => {
    for (let value = 0; value <= 0xffffff; value += 4099) {
      const hex = `#${value.toString(16).padStart(6, '0')}`;
      if (hsbToHex(hexToHsb(hex)) !== hex) fail(hex);
    }
    expect(hsbToHex(hexToHsb('#fffffe'))).toBe('#fffffe');
  });

  it('should have the same color at both ends of the hue', () => {
    expect(hsbToHex({ hue: 360, saturation: 100, brightness: 100 })).toBe('#ff0000');
    expect(hsbToHex({ hue: 210, saturation: 50, brightness: 60 })).toBe('#4d7399');
  });
});
