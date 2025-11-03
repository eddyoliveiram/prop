export type AccountType = 'one-phase' | 'two-phase';
export type AccountStatus = 'active' | 'broken' | 'phase2' | 'funded' | 'paid';

export interface PayoutHistory {
  payoutNumber: number; // 1º, 2º, 3º repasse
  trades: number; // Quantidade de trades nesse repasse
  success: boolean; // true = recebeu repasse, false = quebrou
}

export interface TradeAccount {
  id: number;
  balance: number;
  currentR: number;
  status: AccountStatus;
  phase: 1 | 2 | 3;
  trades: Trade[];
  initialInvestment: number;
  payout?: number;
  accountType: AccountType; // Tipo de conta (Financiada, 1 Fase, 2 Fases)
  wasFunded?: boolean; // Indica se a conta era financiada antes de quebrar
  phase1Trades?: number; // Total de trades na fase 1
  phase2Trades?: number; // Total de trades na fase 2 (apenas 2-phase)
  fundedTrades?: number; // Total ACUMULADO de trades feitos na fase financiada
  payoutHistory?: PayoutHistory[]; // Histórico de repasses (apenas contas financiadas)
}

export interface Trade {
  id: number;
  result: 1 | -1;
  newR: number;
  timestamp: Date;
}

export interface SimulationStats {
  totalAccounts: number;
  activeAccounts: number;
  brokenAccounts: number;
  phase2Accounts: number;
  fundedAccounts: number;
  paidAccounts: number;
  totalInvested: number;
  totalPaidOut: number;
  roi: number;
}

export interface SimulationConfig {
  // Tipo de conta
  accountType: AccountType; // Financiada, 1 Fase ou 2 Fases

  // Metas de progresso (1 Fase / 2 Fases)
  phase1Target: number; // Meta para passar da Fase 1
  phase2Target: number; // Meta para passar da Fase 2 (apenas 2-phase)
  payoutTarget: number; // Meta para receber repasse (conta financiada)

  // Limites de quebra
  phase1BreakR: number; // Limite de perda na Fase 1
  phase2BreakR: number; // Limite de perda na Fase 2 (apenas 2-phase)
  fundedBreakR: number; // Limite de perda conta financiada

  // Sistema de trading
  winRate: number; // Taxa de acerto (0-100%)
  riskRewardRatio: number; // Relação risco/retorno (1 = 1:1, 2 = 1:2)

  // Financeiro
  challengePrice: number;
  numberOfAccounts: number;
  payoutAmount: number;

  // Deprecated (manter por compatibilidade)
  challengeTarget?: number;
  challengeBreakR?: number;
  breakEvenR?: number;
}

export interface SimulationHistory {
  roundNumber: number;
  totalInvested: number;
  totalPaidOut: number;
  brokenAccounts: number;
  paidAccounts: number;
  timestamp: Date;
}
