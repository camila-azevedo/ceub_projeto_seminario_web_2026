import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { calcularDataLembrete, calcularDosagem } from './calculadora';
import { CalculosRepositorio } from './calculos.repositorio';
import { CalcularDto, PedidoLembreteDto } from './dto/calcular.dto';

/** Depois desse tempo, o cálculo não aceita mais pedido de lembrete */
const PRAZO_PEDIDO_LEMBRETE_MS = 2 * 60 * 60 * 1000;

export const AVISO_RESPONSABILIDADE =
  'Orientação calculada a partir da tabela do fabricante cadastrada pela loja. ' +
  'Não substitui a avaliação de um médico-veterinário ou engenheiro-agrônomo. ' +
  'Em caso de dúvida, sintomas ou animal doente, procure um profissional.';

@Injectable()
export class CalculosService {
  constructor(private readonly repositorio: CalculosRepositorio) {}

  /** `agora` é parâmetro para os testes conseguirem fixar a data */
  async calcular(dto: CalcularDto, agora: Date = new Date()) {
    const produto = await this.repositorio.buscarProdutoAtivo(dto.produtoId);
    if (!produto) throw new NotFoundException('Produto não encontrado');

    const regra = await this.repositorio.buscarRegra(dto.produtoId, dto.especieId, dto.medida);
    if (!regra) {
      // Regra de segurança: sem orientação cadastrada, o sistema NÃO inventa dose
      throw new UnprocessableEntityException(
        'Não há orientação cadastrada para esse produto com essa espécie e esse peso/área. ' +
          'Peça ajuda a um funcionário da loja ou consulte um profissional.',
      );
    }

    const resultado = calcularDosagem({
      regra,
      conteudoEmbalagem: produto.conteudoEmbalagem,
      medida: dto.medida,
      quantidade: dto.quantidade,
      inicio: agora,
    });

    const qrcodeId = dto.qrcode ? await this.repositorio.buscarQrCodeId(dto.qrcode) : null;

    const lembrete = dto.lembrete
      ? {
          nome: dto.lembrete.nome,
          whatsapp: dto.lembrete.whatsapp,
          enviarEm: resultado.embalagemInsuficiente ? null : calcularDataLembrete(resultado.dataTermino, agora),
        }
      : null;

    const salvo = await this.repositorio.salvar(
      {
        produtoId: produto.id,
        especieId: regra.especieId,
        regraId: regra.id,
        qrcodeId,
        medida: dto.medida,
        quantidade: dto.quantidade,
        dosePorAplicacao: resultado.dosePorAplicacao,
        unidade: produto.unidade,
        vezesPorDia: resultado.vezesPorDia,
        intervaloDias: resultado.intervaloDias,
        duracaoDias: resultado.duracaoDias,
        dataTermino: resultado.dataTermino,
      },
      lembrete,
    );

    return {
      id: salvo.id,
      produto: { id: produto.id, nome: produto.nome },
      especie: { id: regra.especieId, nome: regra.especieNome },
      medida: dto.medida,
      quantidade: dto.quantidade,
      unidade: produto.unidade,
      ...resultado,
      dataTermino: resultado.dataTermino.toISOString().slice(0, 10),
      fonte: regra.fonte,
      lembreteAgendadoPara: salvo.lembreteEm?.toISOString() ?? null,
      aviso: AVISO_RESPONSABILIDADE,
    };
  }

  /** O cliente vê o resultado e só então decide se quer o lembrete */
  async pedirLembrete(calculoId: string, dto: PedidoLembreteDto, agora: Date = new Date()) {
    const calculo = await this.repositorio.buscarCalculo(calculoId);
    if (!calculo || agora.getTime() - calculo.criadoEm.getTime() > PRAZO_PEDIDO_LEMBRETE_MS) {
      throw new NotFoundException('Cálculo não encontrado. Faça o cálculo novamente.');
    }
    if (calculo.temLembrete) throw new ConflictException('Este cálculo já tem um lembrete agendado.');

    const enviarEm = calcularDataLembrete(calculo.dataTermino, agora);
    if (!enviarEm) {
      throw new UnprocessableEntityException('O produto acaba em poucos dias; não dá tempo de agendar o lembrete.');
    }
    const agendado = await this.repositorio.agendarLembrete(calculoId, { ...dto, enviarEm });
    return { lembreteAgendadoPara: agendado.toISOString() };
  }
}
