import { ConfigService } from '@nestjs/config';
import { MensageiroWhatsappCloud } from './mensageiro-whatsapp-cloud';

/** MOCK do fetch: nenhuma mensagem real é enviada durante o teste */
describe('MensageiroWhatsappCloud', () => {
  const valores: Record<string, string> = { WHATSAPP_TOKEN: 'token-teste', WHATSAPP_PHONE_NUMBER_ID: '123' };
  const config = {
    get: (chave: string, padrao?: string) => valores[chave] ?? padrao,
    getOrThrow: (chave: string) => valores[chave],
  } as unknown as ConfigService;
  const fetchOriginal = global.fetch;

  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  it('chama a API oficial com o template e o token no cabeçalho', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock;

    await new MensageiroWhatsappCloud(config).enviar('5561988887777', 'Olá!');

    const [url, opcoes] = fetchMock.mock.calls[0];
    expect(url).toBe('https://graph.facebook.com/v21.0/123/messages');
    expect(opcoes.headers.Authorization).toBe('Bearer token-teste');
    const corpo = JSON.parse(opcoes.body);
    expect(corpo).toMatchObject({ to: '5561988887777', type: 'template', template: { name: 'lembrete_recompra' } });
    expect(corpo.template.components[0].parameters[0].text).toBe('Olá!');
  });

  it('lança erro se o WhatsApp recusar (o lembrete vai para FALHOU)', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 });
    await expect(new MensageiroWhatsappCloud(config).enviar('5561988887777', 'Olá!')).rejects.toThrow('WhatsApp respondeu 401');
  });
});
