/**
 * Quem envia a mensagem para o cliente. O serviço de lembretes só conhece
 * esta interface, não sabe se é WhatsApp de verdade ou um simulador.
 *  - MensageiroWhatsappCloud: API oficial do WhatsApp (produção)
 *  - MensageiroSimulado: só registra no log (desenvolvimento e apresentação)
 *  - Nos testes: um MOCK (jest.fn) que verifica se foi chamado corretamente
 */
export abstract class Mensageiro {
  abstract enviar(telefone: string, texto: string): Promise<void>;
}
