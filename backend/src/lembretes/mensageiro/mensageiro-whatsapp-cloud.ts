import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Mensageiro } from './mensageiro';

/**
 * Envio pela WhatsApp Cloud API (Meta).
 * Mensagens iniciadas pela empresa precisam usar um "template" aprovado pela
 * Meta. O template "lembrete_recompra" deve ter um parâmetro de texto no corpo.
 * O token fica em variável de ambiente, nunca no código.
 */
@Injectable()
export class MensageiroWhatsappCloud extends Mensageiro {
  constructor(private readonly config: ConfigService) {
    super();
  }

  async enviar(telefone: string, texto: string): Promise<void> {
    const versao = this.config.get('WHATSAPP_API_VERSION', 'v21.0');
    const numeroId = this.config.getOrThrow<string>('WHATSAPP_PHONE_NUMBER_ID');
    const resposta = await fetch(`https://graph.facebook.com/${versao}/${numeroId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.getOrThrow<string>('WHATSAPP_TOKEN')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: telefone,
        type: 'template',
        template: {
          name: this.config.get('WHATSAPP_TEMPLATE', 'lembrete_recompra'),
          language: { code: 'pt_BR' },
          components: [{ type: 'body', parameters: [{ type: 'text', text: texto }] }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!resposta.ok) {
      throw new Error(`WhatsApp respondeu ${resposta.status}`);
    }
  }
}
