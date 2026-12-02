import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Calculadora } from './Calculadora';

/**
 * Teste do componente com MOCK do fetch: a API não é chamada de verdade.
 * Verifica o fluxo que o cliente faz no celular.
 */
const PRODUTO = { id: 'p1', nome: 'Ração Cão Adulto 15 kg', marca: 'NutriFicta', categoria: 'RACAO', conteudoEmbalagem: '15000', unidade: 'G', descricao: null };
const RESULTADO = {
  id: 'c1', produto: { id: 'p1', nome: PRODUTO.nome }, especie: { id: 1, nome: 'Cão' }, medida: 15, quantidade: 1, unidade: 'G',
  dosePorAplicacao: 120, totalPorAplicacao: 120, vezesPorDia: 2, intervaloDias: 1, aplicacoesPorEmbalagem: 125,
  duracaoDias: 62, dataTermino: '2027-02-02', embalagemInsuficiente: false, fonte: 'Embalagem',
  lembreteAgendadoPara: null, aviso: 'Não substitui a avaliação de um médico-veterinário.',
};

const resposta = (corpo: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(corpo), { status }));

describe('Calculadora', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn((url: string, opcoes?: RequestInit) => {
      if (url === '/api/produtos') return resposta([PRODUTO]);
      if (url === '/api/produtos/p1') return resposta({ ...PRODUTO, especies: [{ id: 1, nome: 'Cão', tipo: 'ANIMAL' }] });
      if (url === '/api/calculos' && opcoes?.method === 'POST') {
        const corpo = JSON.parse(String(opcoes.body));
        return corpo.medida > 60 ? resposta({ message: 'Não há orientação cadastrada para esse peso.' }, 422) : resposta(RESULTADO, 201);
      }
      if (url === '/api/calculos/c1/lembrete') return resposta({ lembreteAgendadoPara: '2027-01-30T12:00:00.000Z' }, 201);
      return resposta({ message: 'não esperado' }, 500);
    });
    vi.stubGlobal('fetch', fetchMock);
    window.scrollTo = vi.fn();
  });
  afterEach(() => vi.unstubAllGlobals());

  const abrir = () => render(<MemoryRouter><Calculadora /></MemoryRouter>);

  async function preencher(peso: string) {
    const user = userEvent.setup();
    abrir();
    await user.click(await screen.findByRole('radio', { name: /Ração Cão Adulto/ }));
    // Só uma espécie: já vem escolhida
    await user.type(await screen.findByLabelText('Peso de cada cão (kg)'), peso);
    await user.click(screen.getByRole('button', { name: 'Calcular dose' }));
    return user;
  }

  it('mostra a dose, a frequência e a data de recompra', async () => {
    await preencher('15');
    expect(await screen.findByRole('heading', { name: 'Resultado para seu animal' })).toHaveFocus();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByText('por refeição, 2 refeições por dia')).toBeInTheDocument();
    expect(screen.getByText('2 de fevereiro de 2027')).toBeInTheDocument();
    expect(screen.getByText(/médico-veterinário/)).toBeInTheDocument();

    const corpo = JSON.parse(String(fetchMock.mock.calls.find((c) => c[0] === '/api/calculos')![1].body));
    expect(corpo).toMatchObject({ produtoId: 'p1', especieId: 1, medida: 15, quantidade: 1 });
  });

  it('aceita vírgula no peso', async () => {
    await preencher('12,5');
    await screen.findByRole('heading', { name: /Resultado/ });
    const corpo = JSON.parse(String(fetchMock.mock.calls.find((c) => c[0] === '/api/calculos')![1].body));
    expect(corpo.medida).toBe(12.5);
  });

  it('sem peso, avisa o que falta e não chama a API', async () => {
    const user = userEvent.setup();
    abrir();
    await user.click(await screen.findByRole('radio', { name: /Ração Cão Adulto/ }));
    await user.click(await screen.findByRole('button', { name: 'Calcular dose' }));
    expect(screen.getByText('Informe o peso do animal em quilos.')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some((c) => c[0] === '/api/calculos')).toBe(false);
  });

  it('quando não há regra para o peso, mostra a mensagem da API', async () => {
    await preencher('80');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não há orientação cadastrada para esse peso.');
  });

  it('lembrete só é agendado com a autorização marcada', async () => {
    const user = await preencher('15');
    await screen.findByRole('heading', { name: /Resultado/ });
    await user.type(screen.getByLabelText('Seu nome'), 'Ana');
    await user.type(screen.getByLabelText('WhatsApp com DDD'), '61988887777');
    expect(screen.getByLabelText('WhatsApp com DDD')).toHaveValue('(61) 98888-7777');

    await user.click(screen.getByRole('button', { name: 'Agendar lembrete' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Marque a caixa para autorizar a mensagem.');

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Agendar lembrete' }));
    expect(await screen.findByText(/Lembrete agendado/)).toHaveTextContent('30 de janeiro de 2027');
  });
});
