import { Injectable, Logger } from '@nestjs/common';
import { Mensageiro } from './mensageiro';

export interface MensagemSimulada {
  telefone: string;
  texto: string;
  em: Date;
}

/** Usado quando não há credenciais do WhatsApp: guarda as mensagens em memória */
@Injectable()
export class MensageiroSimulado extends Mensageiro {
  private readonly logger = new Logger('WhatsApp (simulado)');
  readonly enviadas: MensagemSimulada[] = [];

  async enviar(telefone: string, texto: string): Promise<void> {
    // Mascara o telefone no log (LGPD: logs sem dado pessoal em texto aberto)
    this.logger.log(`Mensagem para ${telefone.slice(0, 4)}*****${telefone.slice(-2)}`);
    this.enviadas.unshift({ telefone, texto, em: new Date() });
    this.enviadas.splice(50);
  }
}
