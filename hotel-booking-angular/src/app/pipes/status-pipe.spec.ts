import { StatusPipe } from './status-pipe';

describe('StatusPipe', () => {
  it('create an instance', () => {
    const pipe = new StatusPipe();
    expect(pipe).toBeTruthy();
  });

  it('translates a status', () => {
    expect(new StatusPipe().transform('CONFIRMED')).toBe('Confirmée');
  });
});
