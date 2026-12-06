import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from '../components/Layout'
import AppLayout from '../components/app/AppLayout'
import PrivateRoute from './PrivateRoute'
import AdminRoute from './AdminRoute'
import Home from '../pages/Home/Home'
import Login from '../pages/Login/Login'
import Cadastro from '../pages/Cadastro/Cadastro'
import EsqueciSenha from '../pages/EsqueciSenha/EsqueciSenha'
import Painel from '../pages/Conta/Painel'
import Movimentar from '../pages/Conta/Movimentar'
import Extrato from '../pages/Conta/Extrato'
import Cambio from '../pages/Cambio/Cambio'
import Acoes from '../pages/Acoes/Acoes'
import Perfil from '../pages/Perfil/Perfil'
import Admin from '../pages/Admin/Admin'
import Servico from '../pages/Patrimonio/Servico'
import CadernoLista from '../pages/Caderno/Caderno'
import Artigo from '../pages/Caderno/Artigo'
import ScrollManager from '../components/ScrollManager'

// Nova página: crie a pasta em src/pages e registre a rota aqui.
export default function AppRoutes() {
  return (
    <>
    <ScrollManager />
    <Routes>
      {/* Telas de acesso: layout próprio, sem header/footer do site */}
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/esqueci-senha" element={<EsqueciSenha />} />

      {/* Área do cliente: exige login e usa o AppLayout (menu da conta) */}
      <Route element={<PrivateRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/conta" element={<Painel />} />
          <Route path="/conta/movimentar" element={<Movimentar />} />
          <Route path="/conta/extrato" element={<Extrato />} />
          <Route path="/cambio" element={<Cambio />} />
          <Route path="/acoes" element={<Acoes />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<Admin />} />
          </Route>
        </Route>
      </Route>

      {/* Site institucional */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/patrimonio/:slug" element={<Servico />} />
        <Route path="/caderno" element={<CadernoLista />} />
        <Route path="/caderno/:slug" element={<Artigo />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  )
}
