import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProvedorSessao } from '../../lib/sessao';
import { AbrirQr } from '../AbrirQr';
import { Calculadora } from '../Calculadora';
import { Descadastro } from '../Descadastro';
import { Entrar } from './Entrar';
import { Lembretes } from './Lembretes';
import { Painel } from './Painel';
import { ProdutosDoses } from './ProdutosDoses';
import { QrCodes } from './QrCodes';
import { VisaoGeral } from './VisaoGeral';

/** Painel da loja com a API simulada (MOCK do fetch) */
const resposta = (corpo: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(corpo), { status }));

const PRODUTO = { id: 'p1', nome: 'Vermífugo 4 comprimidos', marca: 'VetFicto', categoria: 'MEDICAMENTO', unidade: 'COMPRIMIDO', conteudoEmbalagem: '4', ativo: true, _count: { regras: 1, calculos: 3 } };
const REGRA = { id: 'r1', especie: { id: 1, nome: 'Cão', tipo: 'ANIMAL' }, faixaMin: '10', faixaMax: '20', baseCalculo: 'FIXA', doseValor: '2', vezesPorDia: 1, intervaloDias: 90, fonte: 'Bula', ativa: true, validadoPor: { nome: 'Dona' } };

let chamadas: { url: string; metodo: string; corpo?: unknown }[] = [];
let tokenExpirado = false;

function api(url: string, opcoes: RequestInit = {}) {
  const metodo = opcoes.method ?? 'GET';
  chamadas.push({ url, metodo, corpo: opcoes.body ? JSON.parse(String(opcoes.body)) : undefined });
  if (tokenExpirado && url !== '/api/auth/login') return resposta({ message: 'Unauthorized' }, 401);
  switch (`${metodo} ${url.split('?')[0]}`) {
    case 'POST /api/auth/login': {
      const { senha } = JSON.parse(String(opcoes.body));
      return senha === 'Senha@123'
        ? resposta({ accessToken: 'tok', usuario: { id: 'u1', nome: 'Dona', perfil: 'ADMIN' } })
        : resposta({ message: 'E-mail ou senha inválidos' }, 401);
    }
    case 'GET /api/dashboard':
      return resposta({ calculosTotal: 9, calculosUltimos30Dias: 8, clientesComLembrete: 2, lembretesPendentes: 1, lembretesEnviados: 3, leiturasQrCode: 41, produtosMaisCalculados: [{ produto: 'Ração Cão', calculos: 5 }] });
    case 'GET /api/produtos/todos':
      return resposta([PRODUTO]);
    case 'GET /api/regras':
      return resposta([REGRA]);
    case 'GET /api/especies':
      return resposta([{ id: 1, nome: 'Cão', tipo: 'ANIMAL' }, { id: 4, nome: 'Horta', tipo: 'CULTURA' }]);
    case 'POST /api/regras':
      return (JSON.parse(String(opcoes.body)).faixaMin === 15)
        ? resposta({ message: 'Já existe uma regra ativa cobrindo essa faixa.' }, 409)
        : resposta({ id: 'r2' }, 201);
    case 'PATCH /api/regras/r1/desativar':
      return resposta({ id: 'r1', ativa: false });
    case 'GET /api/lembretes':
      return resposta([
        { id: 'l1', enviarEm: '2027-01-30T12:00:00Z', status: 'PENDENTE', tentativas: 0, enviadoEm: null, cliente: { nome: 'Ana' }, calculo: { produto: { nome: 'Ração' } } },
        { id: 'l2', enviarEm: '2026-12-01T12:00:00Z', status: 'ENVIADO', tentativas: 1, enviadoEm: '2026-12-01T12:05:00Z', cliente: { nome: 'Bia' }, calculo: { produto: { nome: 'Adubo' } } },
      ]);
    case 'GET /api/lembretes/simulador':
      return resposta([{ telefone: '5561988887777', texto: 'Olá, Bia! O produto deve acabar.', em: '2026-12-01T12:05:00Z' }]);
    case 'POST /api/lembretes/processar':
      return resposta({ enviados: 2, falhas: 1 });
    case 'GET /api/qrcodes':
      return resposta([{ id: 'q1', codigo: 'BALCAO01', descricao: 'Balcão', url: 'http://x/q/BALCAO01', imagem: 'data:image/png;base64,AA', leituras: 27, ativo: true, produto: null, _count: { calculos: 3 } }]);
    case 'POST /api/qrcodes':
      return resposta({ id: 'q2' }, 201);
    case 'GET /api/qrcodes/abrir/RACAO':
      return resposta({ codigo: 'RACAO', produtoId: 'p9' });
    case 'GET /api/qrcodes/abrir/VELHO':
      return resposta({ message: 'QR Code não encontrado' }, 404);
    case 'POST /api/clientes/descadastro/tok-1':
      return resposta({ message: 'ok' });
    default:
      return resposta([], 200);
  }
}

function abrir(caminho: string) {
  return render(
    <ProvedorSessao>
      <MemoryRouter initialEntries={[caminho]}>
        <Routes>
          <Route index element={<Calculadora />} />
          <Route path="q/:codigo" element={<AbrirQr />} />
          <Route path="descadastro/:token" element={<Descadastro />} />
          <Route path="loja/entrar" element={<Entrar />} />
          <Route path="loja" element={<Painel />}>
            <Route index element={<VisaoGeral />} />
            <Route path="produtos" element={<ProdutosDoses />} />
            <Route path="lembretes" element={<Lembretes />} />
            <Route path="qrcodes" element={<QrCodes />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ProvedorSessao>,
  );
}

const logar = () => sessionStorage.setItem('cimdp-sessao', JSON.stringify({ token: 'tok', usuario: { id: 'u1', nome: 'Dona', perfil: 'ADMIN' } }));

describe('Painel da loja', () => {
  beforeEach(() => {
    chamadas = [];
    tokenExpirado = false;
    sessionStorage.clear();
    vi.stubGlobal('fetch', vi.fn(api));
    window.scrollTo = vi.fn();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sem login, manda para a tela de entrar', async () => {
    abrir('/loja');
    expect(await screen.findByRole('heading', { name: 'Acesso da loja' })).toBeInTheDocument();
  });

  it('login errado mostra o erro; certo abre o painel', async () => {
    const user = userEvent.setup();
    abrir('/loja/entrar');
    await user.type(screen.getByLabelText('E-mail'), 'dona@cimdp.app');
    await user.type(screen.getByLabelText('Senha'), 'errada123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos');

    await user.clear(screen.getByLabelText('Senha'));
    await user.type(screen.getByLabelText('Senha'), 'Senha@123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('cálculos nos últimos 30 dias')).toBeInTheDocument();
    expect(screen.getByText('41')).toBeInTheDocument();
    // O token vai no cabeçalho Authorization
    const fetchMock = vi.mocked(fetch);
    const dashboard = fetchMock.mock.calls.find((c) => c[0] === '/api/dashboard')!;
    expect((dashboard[1]!.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('token expirado encerra a sessão', async () => {
    logar();
    tokenExpirado = true;
    abrir('/loja');
    expect(await screen.findByRole('heading', { name: 'Acesso da loja' })).toBeInTheDocument();
    expect(sessionStorage.getItem('cimdp-sessao')).toBeNull();
  });

  it('produtos e doses: lista regras, mostra conflito do banco e cadastra', async () => {
    logar();
    const user = userEvent.setup();
    abrir('/loja/produtos');
    await user.click(await screen.findByRole('button', { name: /Vermífugo 4 comprimidos/ }));
    expect(await screen.findByText('10 a 20 kg')).toBeInTheDocument();
    expect(screen.getByText('a cada 90 dias')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Para'), '1');
    await user.type(screen.getByLabelText('De (kg)'), '15');
    await user.type(screen.getByLabelText('Até, sem incluir (kg)'), '25');
    await user.type(screen.getByLabelText(/^Dose/), '3');
    await user.type(screen.getByLabelText('De onde veio a dose'), 'Bula do fabricante');
    await user.click(screen.getByRole('button', { name: 'Cadastrar dose' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe uma regra ativa cobrindo essa faixa.');

    await user.clear(screen.getByLabelText('De (kg)'));
    await user.type(screen.getByLabelText('De (kg)'), '20');
    await user.click(screen.getByRole('button', { name: 'Cadastrar dose' }));
    expect(await screen.findByText('Dose cadastrada.')).toBeInTheDocument();
    const enviada = chamadas.filter((c) => c.metodo === 'POST' && c.url === '/api/regras').pop()!.corpo;
    expect(enviada).toMatchObject({ produtoId: 'p1', especieId: 1, faixaMin: 20, faixaMax: 25, baseCalculo: 'FIXA', doseValor: 3, intervaloDias: 1 });

    await user.click(screen.getByRole('button', { name: 'Desativar' }));
    await waitFor(() => expect(chamadas.some((c) => c.url === '/api/regras/r1/desativar')).toBe(true));
  });

  it('lembretes: situação em português, envio manual e simulador', async () => {
    logar();
    const user = userEvent.setup();
    abrir('/loja/lembretes');
    expect(await screen.findByText('Agendado')).toBeInTheDocument();
    expect(screen.getByText('Enviado')).toBeInTheDocument();
    expect(await screen.findByText('Olá, Bia! O produto deve acabar.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Enviar os vencidos agora' }));
    expect(await screen.findByText('2 enviado(s), 1 com falha.')).toBeInTheDocument();
  });

  it('QR Codes: mostra leituras e gera um novo', async () => {
    logar();
    const user = userEvent.setup();
    abrir('/loja/qrcodes');
    expect(await screen.findByText('27 leituras, 3 cálculos')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Onde vai ficar'), 'Prateleira de adubos');
    await user.click(screen.getByRole('button', { name: 'Gerar QR Code' }));
    await waitFor(() => expect(chamadas.find((c) => c.metodo === 'POST' && c.url === '/api/qrcodes')?.corpo).toEqual({ descricao: 'Prateleira de adubos' }));
  });

  it('sair encerra a sessão', async () => {
    logar();
    const user = userEvent.setup();
    abrir('/loja');
    await user.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('heading', { name: 'Acesso da loja' })).toBeInTheDocument();
  });
});

describe('Páginas públicas', () => {
  beforeEach(() => {
    chamadas = [];
    vi.stubGlobal('fetch', vi.fn(api));
    window.scrollTo = vi.fn();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('QR desativado mostra aviso e link para a calculadora', async () => {
    abrir('/q/VELHO');
    expect(await screen.findByRole('alert')).toHaveTextContent('não está mais ativo');
  });

  it('QR ativo conta a leitura e abre a calculadora', async () => {
    abrir('/q/RACAO');
    expect(await screen.findByRole('heading', { name: 'Quanto usar, e quando comprar de novo' })).toBeInTheDocument();
    expect(chamadas.some((c) => c.url === '/api/qrcodes/abrir/RACAO')).toBe(true);
  });

  it('descadastro pelo link da mensagem', async () => {
    const user = userEvent.setup();
    abrir('/descadastro/tok-1');
    await user.click(screen.getByRole('button', { name: 'Parar de receber' }));
    expect(await screen.findByText(/não vai mais receber lembretes/)).toBeInTheDocument();
  });
});
