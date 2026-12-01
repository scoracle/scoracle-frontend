import { render } from '../../tests/render';
import { expect, it } from 'vitest';
import ButterflyChart from './ButterflyChart';

it('uses the same magnitude scale on both wings while distinguishing sign, zero and absence', () => {
  const rows = [
    { label: 'Finishing', left: -1, right: 2 },
    { label: 'Passing', left: 0, right: null },
  ];
  const { container } = render(() => <ButterflyChart comparing rows={rows} />);
  const wings = container.querySelectorAll('.butterfly-wing');
  expect([...wings].map(wing => wing.textContent)).toEqual(['-1', '+2', '0', '—']);
  expect(wings[0].querySelector<HTMLElement>('.negative')?.style.width).toBe('50%');
  expect(wings[1].querySelector<HTMLElement>('.wing-bar')?.style.width).toBe('100%');
  expect(wings[2].querySelector('.average')).not.toBeNull();
  expect(wings[3].querySelector('.wing-bar')).toBeNull();
});
