import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './componentes/Layout';
import { ProvedorSessao } from './lib/sessao';
import { AbrirQr } from './paginas/AbrirQr';
import { Calculadora } from './paginas/Calculadora';
import { Descadastro } from './paginas/Descadastro';
import { Entrar } from './paginas/loja/Entrar';
import { Lembretes } from './paginas/loja/Lembretes';
import { Painel } from './paginas/loja/Painel';
import { ProdutosDoses } from './paginas/loja/ProdutosDoses';
import { QrCodes } from './paginas/loja/QrCodes';
import { VisaoGeral } from './paginas/loja/VisaoGeral';

export function App() {
  return (
    <ProvedorSessao>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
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
            <Route path="*" element={<p>Página não encontrada.</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProvedorSessao>
  );
}
