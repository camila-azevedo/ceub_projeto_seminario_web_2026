/// <reference types="cypress" />
// Fluxo do cliente no balcão, com a API e o banco de verdade (dados do seed)

describe('Calculadora (cliente)', () => {
  it('abre pelo QR Code da prateleira e calcula a ração', () => {
    cy.visit('/q/RACAOCAO');
    cy.contains('Ração Cão Adulto 15 kg');
    cy.contains('label', 'Cão').click();
    cy.get('input[inputmode=decimal]').type('15');
    cy.contains('button', 'Calcular dose').click();

    cy.focused().should('contain.text', 'Resultado para seu animal');
    cy.contains('120');
    cy.contains('por refeição, 2 refeições por dia');
    cy.contains('médico-veterinário');
  });

  it('agenda o lembrete no WhatsApp somente com autorização', () => {
    cy.visit('/q/RACAOCAO');
    cy.contains('label', 'Cão').click();
    cy.get('input[inputmode=decimal]').type('20');
    cy.contains('button', 'Calcular dose').click();

    cy.contains('label', 'Seu nome').click().type('Cliente Cypress');
    cy.contains('label', 'WhatsApp com DDD').click().type('61955554444');
    cy.contains('button', 'Agendar lembrete').click();
    cy.contains('Marque a caixa para autorizar a mensagem.');

    cy.get('input[type=checkbox]').check();
    cy.contains('button', 'Agendar lembrete').click();
    cy.contains('Lembrete agendado');
  });

  it('vermífugo para gato mostra meio comprimido', () => {
    cy.visit('/');
    cy.contains('label', 'Vermífugo').click();
    cy.contains('label', 'Gato').click();
    cy.get('input[inputmode=decimal]').type('3');
    cy.contains('button', 'Calcular dose').click();
    cy.contains('½');
    cy.contains('a cada 3 meses');
  });

  it('peso sem regra cadastrada: não inventa dose', () => {
    cy.visit('/q/RACAOCAO');
    cy.contains('label', 'Cão').click();
    cy.get('input[inputmode=decimal]').type('90');
    cy.contains('button', 'Calcular dose').click();
    cy.get('[role=alert]').should('contain.text', 'Não há orientação cadastrada');
  });
});
