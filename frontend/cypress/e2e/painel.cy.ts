/// <reference types="cypress" />
// Painel da loja, com a API e o banco de verdade (dados do seed)

describe('Painel da loja', () => {
  const entrar = (email = 'dona@cimdp.app', senha = 'Senha@123') => {
    cy.visit('/loja/entrar');
    cy.get('#email').type(email);
    cy.get('#senha').type(senha, { log: false });
    cy.contains('button', 'Entrar').click();
  };

  beforeEach(() => cy.viewport(1280, 900));

  it('recusa senha errada', () => {
    entrar('dona@cimdp.app', 'senha-errada');
    cy.get('[role=alert]').should('contain.text', 'E-mail ou senha inválidos');
  });

  it('mostra os indicadores da loja', () => {
    entrar();
    cy.contains('cálculos nos últimos 30 dias');
    cy.contains('Produtos mais consultados');
  });

  it('banco recusa dose com faixa sobreposta', () => {
    entrar();
    cy.contains('a', 'Produtos e doses').click();
    cy.contains('button', 'Ração Cão Adulto 15 kg').click();
    cy.get('#regra-especieId').select('Cão');
    cy.get('#regra-faixaMin').type('20');
    cy.get('#regra-faixaMax').type('30');
    cy.get('#regra-doseValor').type('7');
    cy.get('#regra-fonte').type('Teste Cypress');
    cy.contains('button', 'Cadastrar dose').click();
    cy.get('[role=alert]').should('contain.text', 'Já existe uma regra ativa');
  });

  it('envia os lembretes vencidos pelo WhatsApp simulado', () => {
    entrar();
    cy.contains('a', 'Lembretes').click();
    cy.contains('button', 'Enviar os vencidos agora').click();
    cy.get('[role=status]').should('exist');
  });

  it('funcionário do balcão não vê o botão de envio manual', () => {
    entrar('balcao@cimdp.app');
    cy.contains('a', 'Lembretes').click();
    cy.contains('Lembretes no WhatsApp');
    cy.contains('button', 'Enviar os vencidos agora').should('not.exist');
  });
});
