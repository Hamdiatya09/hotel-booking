import { MoneyPipe } from './money-pipe';

describe('MoneyPipe', () => {
  it('create an instance', () => {
    const pipe = new MoneyPipe();
    expect(pipe).toBeTruthy();
  });

  it('formats an amount in dinars', () => {
    expect(new MoneyPipe().transform(140).replace(/\s/g, ' ')).toBe('140,00 DT');
  });
});
