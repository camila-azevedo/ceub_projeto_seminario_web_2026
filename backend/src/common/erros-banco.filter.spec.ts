import { codigoPostgres } from './erros-banco.filter';

describe('codigoPostgres', () => {
  it('lê o código do erro original do driver', () => {
    expect(codigoPostgres({ meta: { driverAdapterError: { cause: { originalCode: '23P01' } } } })).toBe('23P01');
  });
  it('lê o código pela mensagem quando não vem estruturado', () => {
    expect(codigoPostgres({ message: 'Database error. Code: `23514`. Message: ...' })).toBe('23514');
  });
  it('sem código devolve undefined', () => expect(codigoPostgres({ message: 'outro erro' })).toBeUndefined());
});
