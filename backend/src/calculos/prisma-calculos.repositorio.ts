import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CalculoExistente, CalculosRepositorio, NovoCalculo, NovoLembrete, ProdutoParaCalculo, RegraEncontrada } from './calculos.repositorio';

@Injectable()
export class PrismaCalculosRepositorio extends CalculosRepositorio {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarProdutoAtivo(id: string): Promise<ProdutoParaCalculo | null> {
    const p = await this.prisma.produto.findFirst({ where: { id, ativo: true } });
    return p && { id: p.id, nome: p.nome, conteudoEmbalagem: Number(p.conteudoEmbalagem), unidade: p.unidade };
  }

  async buscarRegra(produtoId: string, especieId: number, medida: number): Promise<RegraEncontrada | null> {
    const r = await this.prisma.regraDosagem.findFirst({
      where: { produtoId, especieId, ativa: true, faixaMin: { lte: medida }, faixaMax: { gt: medida } },
      include: { especie: true },
    });
    return (
      r && {
        id: r.id,
        especieId: r.especieId,
        especieNome: r.especie.nome,
        baseCalculo: r.baseCalculo,
        doseValor: Number(r.doseValor),
        vezesPorDia: r.vezesPorDia,
        intervaloDias: r.intervaloDias,
        fonte: r.fonte,
      }
    );
  }

  async buscarQrCodeId(codigo: string): Promise<string | null> {
    const qr = await this.prisma.qrCode.findFirst({ where: { codigo, ativo: true }, select: { id: true } });
    return qr?.id ?? null;
  }

  /** Cria o cliente ou atualiza nome e consentimento (guarda a data do aceite) */
  private async clienteComConsentimento(tx: Transacao, l: NovoLembrete): Promise<string> {
    const agora = new Date();
    const existente = await tx.cliente.findUnique({ where: { whatsapp: l.whatsapp } });
    const cliente = existente
      ? await tx.cliente.update({
          where: { id: existente.id },
          data: { nome: l.nome, consentimento: true, consentimentoEm: existente.consentimento ? existente.consentimentoEm : agora },
        })
      : await tx.cliente.create({ data: { nome: l.nome, whatsapp: l.whatsapp, consentimento: true, consentimentoEm: agora } });
    return cliente.id;
  }

  async salvar(c: NovoCalculo, l: NovoLembrete | null) {
    return this.prisma.$transaction(async (tx) => {
      const clienteId = l ? await this.clienteComConsentimento(tx, l) : null;

      const calculo = await tx.calculo.create({ data: { ...c, clienteId } });

      let lembreteEm: Date | null = null;
      if (l && clienteId && l.enviarEm) {
        const lembrete = await tx.lembrete.create({
          data: { calculoId: calculo.id, clienteId, enviarEm: l.enviarEm },
        });
        lembreteEm = lembrete.enviarEm;
      }
      return { id: calculo.id, lembreteEm };
    });
  }

  async buscarCalculo(id: string): Promise<CalculoExistente | null> {
    const c = await this.prisma.calculo.findUnique({ where: { id }, include: { lembrete: { select: { id: true } } } });
    return c && { id: c.id, dataTermino: c.dataTermino, criadoEm: c.criadoEm, temLembrete: !!c.lembrete };
  }

  async agendarLembrete(calculoId: string, l: NovoLembrete & { enviarEm: Date }): Promise<Date> {
    return this.prisma.$transaction(async (tx) => {
      const clienteId = await this.clienteComConsentimento(tx, l);
      await tx.calculo.update({ where: { id: calculoId }, data: { clienteId } });
      const lembrete = await tx.lembrete.create({ data: { calculoId, clienteId, enviarEm: l.enviarEm } });
      return lembrete.enviarEm;
    });
  }
}

type Transacao = Parameters<Parameters<PrismaService['$transaction']>[0]>[0];
