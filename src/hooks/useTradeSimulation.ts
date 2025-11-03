import { useState, useEffect } from "react";
import { TradeAccount, SimulationStats, SimulationConfig, SimulationHistory } from "@/types/trading";
import { toast } from "@/hooks/use-toast";

export const useTradeSimulation = () => {
  const [config, setConfig] = useState<SimulationConfig>({
    // Tipo de conta
    accountType: 'one-phase', // Padrão: 1 Fase

    // Metas de progresso
    phase1Target: 4, // Meta Fase 1
    phase2Target: 4, // Meta Fase 2 (apenas 2-phase)
    payoutTarget: 4, // Meta repasse (conta financiada)

    // Limites de quebra
    phase1BreakR: -4, // Limite Fase 1
    phase2BreakR: -4, // Limite Fase 2 (apenas 2-phase)
    fundedBreakR: -4, // Limite conta financiada

    // Sistema de trading
    winRate: 50,
    riskRewardRatio: 1,

    // Financeiro
    challengePrice: 196,
    numberOfAccounts: 12,
    payoutAmount: 897,
  });

  // Calcula o saldo inicial e risco por trade baseado no repasse e meta
  const INITIAL_BALANCE = config.payoutAmount;
  const RISK_PER_TRADE = config.payoutAmount / config.phase1Target;

  const [history, setHistory] = useState<SimulationHistory[]>([]);
  const [lastRoundRecorded, setLastRoundRecorded] = useState(false);

  const [accounts, setAccounts] = useState<TradeAccount[]>(() =>
    Array.from({ length: config.numberOfAccounts }, (_, i) => ({
      id: i + 1,
      balance: config.payoutAmount,
      currentR: 0,
      status: 'active' as const,
      phase: 1 as const,
      trades: [],
      initialInvestment: config.challengePrice,
      accountType: config.accountType,
      phase1Trades: 0,
      phase2Trades: 0,
      fundedTrades: 0,
    }))
  );

  // Atualizar contas quando a quantidade mudar
  useEffect(() => {
    const currentCount = accounts.length;
    const newCount = config.numberOfAccounts;

    if (newCount !== currentCount) {
      if (newCount > currentCount) {
        // Adicionar novas contas
        const newAccounts = Array.from({ length: newCount - currentCount }, (_, i) => ({
          id: currentCount + i + 1,
          balance: config.payoutAmount,
          currentR: 0,
          status: 'active' as const,
          phase: 1 as const,
          trades: [],
          initialInvestment: config.challengePrice,
          accountType: config.accountType,
          phase1Trades: 0,
          phase2Trades: 0,
          fundedTrades: 0,
        }));
        setAccounts([...accounts, ...newAccounts]);
      } else {
        // Remover contas extras
        setAccounts(accounts.slice(0, newCount));
      }
    }
  }, [config.numberOfAccounts]);

  // Recriar contas quando o tipo de conta mudar
  useEffect(() => {
    setAccounts((prevAccounts) =>
      prevAccounts.map((account) => ({
        ...account,
        accountType: config.accountType,
      }))
    );
  }, [config.accountType]);

  // Detectar quando todas as contas terminaram e atualizar histórico automaticamente
  useEffect(() => {
    // Rodada termina quando TODAS as contas estão em estado final (não há mais contas ativas ou financiadas operando)
    const allAccountsFinished = accounts.every(
      (account) => account.status === 'broken' || account.status === 'paid'
    );

    const hasAnyTrades = accounts.some(a => a.trades.length > 0);

    // Só registra se todas as contas terminaram, há pelo menos um trade, e ainda não foi registrado
    if (allAccountsFinished && accounts.length > 0 && hasAnyTrades && !lastRoundRecorded) {
      // Contar contas no estado final desta rodada
      const brokenCount = accounts.filter((a) => a.status === 'broken').length;
      const paidCount = accounts.filter((a) => a.status === 'paid').length;

      // Investimento apenas em contas quebradas (que precisam ser recompradas)
      const investedThisRound = history.length === 0
        ? accounts.length * config.challengePrice // Primeira rodada: todas as contas
        : brokenCount * config.challengePrice; // Rodadas seguintes: apenas quebradas

      const currentRoundStats: SimulationHistory = {
        roundNumber: history.length + 1,
        totalInvested: investedThisRound,
        totalPaidOut: accounts.reduce((sum, a) => sum + (a.payout || 0), 0),
        brokenAccounts: brokenCount,
        paidAccounts: paidCount,
        timestamp: new Date(),
      };

      setHistory((prev) => [...prev, currentRoundStats]);
      setLastRoundRecorded(true);

      toast({
        title: "Rodada Finalizada!",
        description: `${paidCount} contas pagas, ${brokenCount} quebradas. Histórico atualizado.`,
      });
    }

    // Resetar flag quando houver contas ativas novamente (após reiniciar)
    if (!allAccountsFinished && lastRoundRecorded) {
      setLastRoundRecorded(false);
    }
  }, [accounts, config.challengePrice, history.length, lastRoundRecorded]);

  const executeTrade = () => {
    setAccounts((prevAccounts) => {
      const newAccounts = prevAccounts.map((account) => {
        if (account.status === 'broken' || account.status === 'paid') {
          return account;
        }

        // Gera trade baseado na win rate configurada
        const isWin = Math.random() * 100 < config.winRate;
        // Se ganhar, aplica o risk:reward ratio (ex: 1:2 = ganha 2R)
        // Se perder, sempre perde 1R
        const tradeResult = isWin ? config.riskRewardRatio : -1;
        const newR = account.currentR + tradeResult;
        const newBalance = account.balance + (tradeResult * RISK_PER_TRADE);

        const newTrade = {
          id: account.trades.length + 1,
          result: tradeResult as 1 | -1,
          newR,
          timestamp: new Date(),
        };

        // === FASE 1 (active, phase 1) ===
        if (account.status === 'active' && account.phase === 1) {
          const newPhase1Trades = (account.phase1Trades || 0) + 1;

          // Quebrou na Fase 1
          if (newR <= config.phase1BreakR) {
            toast({
              title: `Conta #${account.id} Quebrada`,
              description: `Atingiu ${config.phase1BreakR}R na Fase 1`,
              variant: "destructive",
            });
            return {
              ...account,
              currentR: newR,
              balance: newBalance,
              status: 'broken' as const,
              trades: [...account.trades, newTrade],
              phase1Trades: newPhase1Trades,
              wasFunded: false,
            };
          }

          // Passou da Fase 1
          if (newR >= config.phase1Target) {
            // Se é conta de 2 fases, vai para Fase 2
            if (account.accountType === 'two-phase') {
              toast({
                title: `Conta #${account.id} - Fase 2!`,
                description: "Aprovado na Fase 1! Agora é Fase 2",
              });
              return {
                ...account,
                currentR: 0,
                balance: config.payoutAmount,
                status: 'phase2' as const,
                phase: 2 as const,
                trades: [...account.trades, newTrade],
                phase1Trades: newPhase1Trades,
                phase2Trades: 0,
              };
            }

            // Se é conta de 1 fase, vai direto para Financiada
            if (account.accountType === 'one-phase') {
              toast({
                title: `Conta #${account.id} Financiada!`,
                description: "Aprovado! Conta agora está financiada",
              });
              return {
                ...account,
                currentR: 0,
                balance: config.payoutAmount,
                status: 'funded' as const,
                phase: 3 as const,
                trades: [...account.trades, newTrade],
                phase1Trades: newPhase1Trades,
                fundedTrades: 0,
              };
            }
          }

          // Continua na Fase 1
          return {
            ...account,
            currentR: newR,
            balance: newBalance,
            trades: [...account.trades, newTrade],
            phase1Trades: newPhase1Trades,
          };
        }

        // === FASE 2 (phase2, phase 2) - Apenas para contas two-phase ===
        if (account.status === 'phase2' && account.phase === 2) {
          const newPhase2Trades = (account.phase2Trades || 0) + 1;

          // Quebrou na Fase 2
          if (newR <= config.phase2BreakR) {
            toast({
              title: `Conta #${account.id} Quebrada`,
              description: `Atingiu ${config.phase2BreakR}R na Fase 2`,
              variant: "destructive",
            });
            return {
              ...account,
              currentR: newR,
              balance: newBalance,
              status: 'broken' as const,
              trades: [...account.trades, newTrade],
              phase2Trades: newPhase2Trades,
              wasFunded: false,
            };
          }

          // Passou da Fase 2 → Financiada
          if (newR >= config.phase2Target) {
            toast({
              title: `Conta #${account.id} Financiada!`,
              description: "Aprovado na Fase 2! Conta agora está financiada",
            });
            return {
              ...account,
              currentR: 0,
              balance: config.payoutAmount,
              status: 'funded' as const,
              phase: 3 as const,
              trades: [...account.trades, newTrade],
              phase2Trades: newPhase2Trades,
              fundedTrades: 0,
            };
          }

          // Continua na Fase 2
          return {
            ...account,
            currentR: newR,
            balance: newBalance,
            trades: [...account.trades, newTrade],
            phase2Trades: newPhase2Trades,
          };
        }

        // === FINANCIADA (funded, phase 3) ===
        if (account.status === 'funded') {
          const newFundedTrades = (account.fundedTrades || 0) + 1;

          // Quebrou na conta financiada
          if (newR <= config.fundedBreakR) {
            // Atualizar histórico de repasses (registra como falha)
            const currentPayoutHistory = account.payoutHistory || [];
            const payoutNumber = currentPayoutHistory.length + 1;

            const newPayoutHistory = [
              ...currentPayoutHistory,
              {
                payoutNumber,
                trades: newFundedTrades,
                success: false,
              },
            ];

            toast({
              title: `Conta #${account.id} Quebrada`,
              description: `Atingiu ${config.fundedBreakR}R na conta financiada`,
              variant: "destructive",
            });

            return {
              ...account,
              currentR: newR,
              balance: newBalance,
              status: 'broken' as const,
              trades: [...account.trades, newTrade],
              fundedTrades: newFundedTrades,
              wasFunded: true,
              payoutHistory: newPayoutHistory,
            };
          }

          // Atingiu meta de repasse
          if (newR >= config.payoutTarget) {
            const payout = config.payoutAmount;

            // Atualizar histórico de repasses
            const currentPayoutHistory = account.payoutHistory || [];
            const payoutNumber = currentPayoutHistory.length + 1;

            const newPayoutHistory = [
              ...currentPayoutHistory,
              {
                payoutNumber,
                trades: newFundedTrades,
                success: true,
              },
            ];

            toast({
              title: `Conta #${account.id} Paga!`,
              description: `${payoutNumber}º Repasse de R$${payout.toLocaleString()} liberado`,
            });

            return {
              ...account,
              currentR: newR,
              balance: newBalance,
              status: 'paid' as const,
              payout,
              trades: [...account.trades, newTrade],
              fundedTrades: newFundedTrades,
              payoutHistory: newPayoutHistory,
            };
          }

          // Continua financiada
          return {
            ...account,
            currentR: newR,
            balance: newBalance,
            trades: [...account.trades, newTrade],
            fundedTrades: newFundedTrades,
          };
        }

        return account;
      });

      return newAccounts;
    });
  };

  const resetSimulation = (clearHistory: boolean = false) => {
    // Se limpar histórico, limpa tudo e reinicia do zero
    if (clearHistory) {
      setHistory([]);
      setAccounts(
        Array.from({ length: config.numberOfAccounts }, (_, i) => ({
          id: i + 1,
          balance: config.payoutAmount,
          currentR: 0,
          status: 'active' as const,
          phase: 1 as const,
          trades: [],
          initialInvestment: config.challengePrice,
          accountType: config.accountType,
          phase1Trades: 0,
          phase2Trades: 0,
          fundedTrades: 0,
          payoutHistory: undefined,
        }))
      );
      setLastRoundRecorded(false);
      toast({
        title: "Simulação Reiniciada",
        description: "Nova simulação iniciada (histórico limpo)",
      });
      return;
    }

    // Mantém histórico: contas financiadas/pagas continuam, apenas quebradas são recompradas
    setAccounts((prevAccounts) => {
      const newAccounts = prevAccounts.map((account) => {
        // Contas pagas voltam a ser financiadas (resetam payout e R, MANTÉM fundedTrades E payoutHistory)
        if (account.status === 'paid') {
          return {
            ...account,
            status: 'funded' as const,
            currentR: 0,
            balance: config.payoutAmount,
            trades: [],
            payout: undefined, // Remove o payout anterior
            fundedTrades: 0, // Reseta contador de trades para novo ciclo de repasse
            // payoutHistory mantém o histórico completo
          };
        }

        // Contas financiadas continuam financiadas (apenas resetam R e trades, MANTÉM fundedTrades acumulado)
        if (account.status === 'funded') {
          return {
            ...account,
            currentR: 0,
            balance: config.payoutAmount,
            trades: [],
            // fundedTrades mantém o acumulado
          };
        }

        // Contas phase2 continuam na fase 2
        if (account.status === 'phase2') {
          return {
            ...account,
            currentR: 0,
            balance: config.payoutAmount,
            trades: [],
            // phase2Trades mantém o acumulado
          };
        }

        // Contas quebradas são recompradas (voltam ao início - sempre Fase 1)
        if (account.status === 'broken') {
          return {
            ...account,
            status: 'active' as const,
            phase: 1 as const,
            currentR: 0,
            balance: config.payoutAmount,
            trades: [],
            wasFunded: undefined, // Limpa o flag
            initialInvestment: config.challengePrice, // Recompra
            phase1Trades: 0,
            phase2Trades: 0,
            fundedTrades: 0,
            payoutHistory: undefined, // Limpa histórico de repasses
          };
        }

        // Contas ativas (reseta)
        return {
          ...account,
          currentR: 0,
          balance: config.payoutAmount,
          trades: [],
        };
      });

      return newAccounts;
    });

    // Resetar flag para permitir novo registro
    setLastRoundRecorded(false);

    toast({
      title: "Nova Rodada Iniciada",
      description: "Contas quebradas recompradas. Financiadas/Pagas mantidas.",
    });
  };

  // Calcular investimento total da rodada atual
  const currentInvested = history.length === 0
    ? accounts.length * config.challengePrice // Primeira rodada: todas
    : accounts.filter(a => a.status === 'broken').length * config.challengePrice; // Apenas quebradas

  const stats: SimulationStats = {
    totalAccounts: accounts.length,
    activeAccounts: accounts.filter((a) => a.status === 'active').length,
    brokenAccounts: accounts.filter((a) => a.status === 'broken').length,
    phase2Accounts: 0, // Removida fase 2
    fundedAccounts: accounts.filter((a) => a.status === 'funded').length,
    paidAccounts: accounts.filter((a) => a.status === 'paid').length,
    totalInvested: currentInvested,
    totalPaidOut: accounts.reduce((sum, a) => sum + (a.payout || 0), 0),
    roi: currentInvested > 0
      ? ((accounts.reduce((sum, a) => sum + (a.payout || 0), 0) - currentInvested) / currentInvested) * 100
      : 0,
  };

  return {
    accounts,
    stats,
    config,
    history,
    executeTrade,
    resetSimulation,
    updateConfig: (newConfig: SimulationConfig) => {
      console.log('updateConfig called with:', newConfig);
      setConfig(newConfig);
    },
  };
};
