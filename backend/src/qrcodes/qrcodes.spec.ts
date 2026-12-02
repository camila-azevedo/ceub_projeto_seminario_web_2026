import { gerarCodigo } from './qrcodes.controller';

describe('gerarCodigo', () => {
  it('gera código de 8 caracteres sem letras confusas (0, O, 1, l, I)', () => {
    for (let i = 0; i < 200; i++) {
      const c = gerarCodigo();
      expect(c).toMatch(/^[A-Za-z2-9]{8}$/);
      expect(c).not.toMatch(/[0O1lI]/);
    }
  });
  it('não repete códigos', () => {
    const codigos = new Set(Array.from({ length: 1000 }, () => gerarCodigo()));
    expect(codigos.size).toBe(1000);
  });
});
