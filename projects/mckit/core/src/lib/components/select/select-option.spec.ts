import { findByText, findEnabled, optionLabel, searchOptions, toSelectOption } from './select-option';

describe('select options', () => {
  const create = (...labels: string[]) => labels.map(label => toSelectOption({ label, value: label, disabled: label.startsWith('-') }));

  it('should read the label and the value of the option, also inside of other objects', () => {
    const user = { id: 7, name: { first: 'Ana' }, 'a.b': 'dots' };
    expect(toSelectOption(user, 'name.first', 'id')).toEqual({ label: 'Ana', value: 7, isDisabled: false });
    expect(toSelectOption(user, 'a.b').label).toBe('dots');
    expect(toSelectOption(user, 'name.first').value).toBe(user);
    expect(toSelectOption({ id: 0, name: null }, 'name', 'id')).toEqual({ label: '', value: 0, isDisabled: false });
    expect(toSelectOption(user, 'name.last.other', 'missing')).toEqual({ label: '', value: undefined, isDisabled: false });
  });

  it('should need no configuration for texts, numbers and `{ label, value }`', () => {
    expect(toSelectOption('One')).toEqual({ label: 'One', value: 'One', isDisabled: false });
    expect(toSelectOption(0)).toEqual({ label: '0', value: 0, isDisabled: false });
    expect(toSelectOption({ label: 'One', value: 1, disabled: true })).toEqual({ label: 'One', value: 1, isDisabled: true });
    expect(toSelectOption({ label: 'None', value: null })).toEqual({ label: 'None', value: null, isDisabled: false });
    expect(optionLabel(null)).toBe('');
  });

  it('should search without accents or capital letters', () => {
    const options = create('Córdoba', 'Mendoza', 'Concordia');
    const search = (text: string) => searchOptions(options, text).map(({ label }) => label);
    expect(search(' CORD')).toEqual(['Córdoba', 'Concordia']);
    expect(search('ó')).toEqual(['Córdoba', 'Mendoza', 'Concordia']);
    expect(search('  ').length).toBe(3);
    expect(search('x')).toEqual([]);
  });

  it('should skip the disabled options', () => {
    const options = create('-a', 'b', '-c', 'd', '-e');
    expect([findEnabled(options, 0, 1), findEnabled(options, 2, 1), findEnabled(options, 4, 1)]).toEqual([1, 3, -1]);
    expect([findEnabled(options, 4, -1), findEnabled(options, 2, -1), findEnabled(options, 0, -1)]).toEqual([3, 1, -1]);
    expect(findByText(options, '-')).toBe(-1);
  });

  it('should find the option with the whole text before the ones that start with it', () => {
    const options = create('Option 10', 'Option 1', 'Other');
    expect([findByText(options, 'option 1'), findByText(options, 'o'), findByText(options, 'OT'), findByText(options, 'x')]).toEqual([1, 0, 2, -1]);
  });
});
