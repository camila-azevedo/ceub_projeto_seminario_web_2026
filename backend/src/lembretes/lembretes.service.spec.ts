import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { LembretesService, montarTextoLembrete } from './lembretes.service';
import { Mensageiro } from './mensageiro/mensageiro';

/**
 * MOCK: objetos de mentira criados com jest.fn(). Não fazem nada de verdade;
 * servem para verificar SE e COMO o serviço chamou o WhatsApp e o banco.
 */
describe('LembretesService (com MOCK do WhatsApp e do banco)', () => {
  const lembreteDoBanco = {
    id: 'l1',
    cliente: { nome: 'Ana', whatsapp: '5561988887777', tokenDescadastro: 'tok-123' },
    calculo: { dataTermino: new Date('2027-02-02T00:00:00Z'), produto: { nome: 'Ração Cão 15 kg' } },
  };

  function montar(enviar: jest.Mock) {
    const prisma = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'l1', calculo_id: 'c1', cliente_id: 'cl1', tentativas: 0 }]),
      lembrete: {
        findUniqueOrThrow: jest.fn().mockResolvedValue(lembreteDoBanco),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    const mensageiro: Mensageiro = { enviar };
    const config = { get: jest.fn((_: string, padrao: string) => padrao) } as unknown as ConfigService;
    const service = new LembretesService(prisma as unknown as PrismaService, mensageiro, config);
    return { service, prisma };
  }

  it('envia a mensagem com o link de descadastro e marca como ENVIADO', async () => {
    const enviar = jest.fn().mockResolvedValue(undefined);
    const { service, prisma } = montar(enviar);

    await expect(service.processarPendentes()).resolves.toEqual({ enviados: 1, falhas: 0 });

    expect(enviar).toHaveBeenCalledTimes(1);
    const [telefone, texto] = enviar.mock.calls[0];
    expect(telefone).toBe('5561988887777');
    expect(texto).toContain('Ração Cão 15 kg');
    expect(texto).toContain('02/02/2027');
    expect(texto).toContain('/descadastro/tok-123');
    expect(prisma.lembrete.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'ENVIADO' }) }),
    );
  });

  it('se o WhatsApp falhar, marca FALHOU e guarda o erro para tentar de novo', async () => {
    const enviar = jest.fn().mockRejectedValue(new Error('WhatsApp respondeu 500'));
    const { service, prisma } = montar(enviar);

    await expect(service.processarPendentes()).resolves.toEqual({ enviados: 0, falhas: 1 });
    expect(prisma.lembrete.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'FALHOU', ultimoErro: 'WhatsApp respondeu 500' }),
      }),
    );
  });

  it('sem lembretes vencidos, não chama o WhatsApp', async () => {
    const enviar = jest.fn();
    const { service, prisma } = montar(enviar);
    prisma.$queryRaw.mockResolvedValue([]);
    await expect(service.processarPendentes()).resolves.toEqual({ enviados: 0, falhas: 0 });
    expect(enviar).not.toHaveBeenCalled();
  });

  it('monta o texto com a data no formato brasileiro', () => {
    const texto = montarTextoLembrete({
      nome: 'Ana', produto: 'Adubo', dataTermino: new Date('2027-03-10T00:00:00Z'), linkDescadastro: 'http://x/d/1',
    });
    expect(texto).toBe(
      'Olá, Ana! Pelo cálculo que você fez na loja, o produto "Adubo" deve acabar por volta de 10/03/2027. ' +
        'Que tal já garantir o próximo? Para não receber mais lembretes: http://x/d/1',
    );
  });
});
