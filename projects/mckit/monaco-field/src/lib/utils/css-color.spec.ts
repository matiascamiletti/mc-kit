import { resolveCssVariableColor, toHexColor } from './css-color';

describe('css-color utils', () => {
  describe('toHexColor', () => {
    it('should keep hex colors untouched', () => {
      expect(toHexColor('#334155')).toBe('#334155');
      expect(toHexColor(' #FFFFFF ')).toBe('#FFFFFF');
    });

    it('should convert rgb() values to hex', () => {
      expect(toHexColor('rgb(51, 65, 85)')).toBe('#334155');
      expect(toHexColor('rgb(255 255 255)')).toBe('#ffffff');
    });

    it('should convert rgba() values to hex including the alpha channel', () => {
      expect(toHexColor('rgba(0, 0, 0, 0.5)')).toBe('#00000080');
      expect(toHexColor('rgb(255 0 0 / 50%)')).toBe('#ff000080');
    });

    it('should return undefined for values Monaco cannot understand', () => {
      expect(toHexColor('')).toBeUndefined();
      expect(toHexColor('light-dark(#334155, #ffffff)')).toBeUndefined();
      expect(toHexColor('oklch(0.7 0.1 200)')).toBeUndefined();
    });
  });

  describe('resolveCssVariableColor', () => {
    const variable = '--mc-test-color';

    afterEach(() => {
      document.documentElement.style.removeProperty(variable);
      document.documentElement.style.removeProperty('color-scheme');
    });

    it('should resolve a plain hex variable', () => {
      document.documentElement.style.setProperty(variable, '#334155');

      expect(resolveCssVariableColor(variable, document)).toBe('#334155');
    });

    it('should resolve light-dark() tokens to the color of the active scheme', () => {
      document.documentElement.style.setProperty(variable, 'light-dark(light-dark(#334155, #3f3f46), #ffffff)');

      document.documentElement.style.setProperty('color-scheme', 'light');
      expect(resolveCssVariableColor(variable, document)).toBe('#334155');

      document.documentElement.style.setProperty('color-scheme', 'dark');
      expect(resolveCssVariableColor(variable, document)).toBe('#ffffff');
    });

    it('should return undefined when the variable is not defined', () => {
      expect(resolveCssVariableColor('--mc-missing-color', document)).toBeUndefined();
    });

    it('should use the fallback only when the variable is not defined', () => {
      document.documentElement.style.setProperty('color-scheme', 'dark');
      const fallback = `var(${variable}, light-dark(#fff, #09090b))`;
      expect(resolveCssVariableColor('--mc-missing-color', document, fallback)).toBe('#09090b');

      document.documentElement.style.setProperty(variable, '#334155');
      expect(resolveCssVariableColor('--mc-missing-color', document, fallback)).toBe('#334155');
      expect(resolveCssVariableColor(variable, document, '#fff')).toBe('#334155');
    });

    it('should not leave probe elements in the document', () => {
      const before = document.body.childElementCount;

      resolveCssVariableColor(variable, document);

      expect(document.body.childElementCount).toBe(before);
    });
  });
});
