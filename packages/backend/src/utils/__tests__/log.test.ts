import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { log } from '../log.js';

describe('log util', () => {
  let consoleLogSpy: any;
  let consoleErrorSpy: any;

  beforeEach(() => {
    vi.clearAllMocks();
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  /* ---------------------------------- */
  /* INFO */
  /* ---------------------------------- */

  it('info should log the message as-is', () => {
    log.info('test message');
    expect(consoleLogSpy).toHaveBeenCalledWith('test message');
  });

  /* ---------------------------------- */
  /* SUCCESS */
  /* ---------------------------------- */

  it('success should log the message as-is', () => {
    log.success('yay');
    expect(consoleLogSpy).toHaveBeenCalledWith('yay');
  });

  /* ---------------------------------- */
  /* DEBUG */
  /* ---------------------------------- */

  it('debug should log message as-is', () => {
    log.debug('raw debug');
    expect(consoleLogSpy).toHaveBeenCalledWith('raw debug');
  });

  /* ---------------------------------- */
  /* ERROR WITH ERROR OBJECT */
  /* ---------------------------------- */

  it('error should log the message and error details when given an Error', () => {
    const err = new Error('boom');

    log.error('something bad', err);

    expect(consoleErrorSpy).toHaveBeenNthCalledWith(1, 'something bad');

    expect(consoleErrorSpy).toHaveBeenNthCalledWith(2, err.message);

    expect(consoleErrorSpy).toHaveBeenNthCalledWith(3, err.stack);
  });

  /* ---------------------------------- */
  /* ERROR WITHOUT ERROR OBJECT */
  /* ---------------------------------- */

  it('error should log the message and stringify a non-Error value', () => {
    log.error('no object', { test: true });

    expect(consoleErrorSpy).toHaveBeenNthCalledWith(1, 'no object');

    expect(consoleErrorSpy).toHaveBeenNthCalledWith(
      2,
      JSON.stringify({ test: true }, null, 2)
    );
  });

  /* ---------------------------------- */
  /* ERROR WITH NO SECOND ARG */
  /* ---------------------------------- */

  it('error should log the message and stringify undefined when no error is given', () => {
    log.error('no object');

    expect(consoleErrorSpy).toHaveBeenNthCalledWith(1, 'no object');

    expect(consoleErrorSpy).toHaveBeenNthCalledWith(
      2,
      JSON.stringify(undefined, null, 2)
    );
  });
});
