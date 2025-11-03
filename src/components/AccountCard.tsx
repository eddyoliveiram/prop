import { TradeAccount, SimulationConfig } from "@/types/trading";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, DollarSign, Activity, CheckCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface AccountCardProps {
  account: TradeAccount;
  config: SimulationConfig;
}

const statusConfig = {
  active: { label: "Fase 1", variant: "default" as const },
  phase2: { label: "Fase 2", variant: "secondary" as const },
  funded: { label: "Financiada", variant: "default" as const },
  broken: { label: "Quebrada", variant: "destructive" as const },
  paid: { label: "Paga", variant: "default" as const },
};

export const AccountCard = ({ account, config }: AccountCardProps) => {
  const statusCfg = statusConfig[account.status];

  // Arredondar currentR para 1 casa decimal para evitar erros de ponto flutuante
  const roundedR = Math.round(account.currentR * 10) / 10;
  const isPositive = roundedR >= 0;

  // Determinar cor do contador R
  const getCounterColor = () => {
    // Conta paga: sempre verde
    if (account.status === 'paid') return "text-success";

    // Conta financiada: baseado no progresso, não no sinal
    if (account.status === 'funded') {
      // Verde apenas se atingiu a meta de payout
      if (roundedR >= config.payoutTarget) return "text-success";
      // Caso contrário, baseado no sinal (positivo/negativo)
      return isPositive ? "text-primary" : "text-destructive";
    }

    // Outras fases: sempre baseado no sinal
    return "text-primary";
  };

  const counterColor = getCounterColor();

  // Calcular progresso baseado nas configurações dinâmicas
  const getProgressPercent = () => {
    if (account.status === 'active') {
      // Fase 1: Range de phase1BreakR até +phase1Target
      const range = config.phase1Target - config.phase1BreakR;
      return ((roundedR - config.phase1BreakR) / range) * 100;
    }
    if (account.status === 'phase2') {
      // Fase 2: Range de phase2BreakR até +phase2Target
      const range = config.phase2Target - config.phase2BreakR;
      return ((roundedR - config.phase2BreakR) / range) * 100;
    }
    if (account.status === 'funded') {
      // Financiada: Range de fundedBreakR até +payoutTarget
      const range = config.payoutTarget - config.fundedBreakR;
      return ((roundedR - config.fundedBreakR) / range) * 100;
    }
    return 0;
  };

  const progressPercent = getProgressPercent();

  // Determinar label e cor para contas quebradas
  const getBrokenLabel = () => {
    if (account.status === 'broken') {
      if (account.wasFunded) {
        return { label: "Quebrada (Financiada)", color: "bg-orange-500" };
      }
      return { label: "Quebrada (Desafio)", color: "bg-destructive" };
    }
    return null;
  };

  const brokenInfo = getBrokenLabel();

  return (
    <Card className={cn(
      "p-4 transition-all duration-300 hover:shadow-glow",
      account.status === 'broken' && "opacity-60",
      account.status === 'funded' && "border-success",
      account.status === 'paid' && "border-success bg-success/5"
    )}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-lg">Conta #{account.id}</h3>
          {brokenInfo ? (
            <Badge className={cn("mt-1 text-white", brokenInfo.color)}>
              {brokenInfo.label}
            </Badge>
          ) : (
            <Badge variant={statusCfg.variant} className="mt-1">
              {statusCfg.label}
            </Badge>
          )}
        </div>
        <div className={cn("flex items-center gap-1 font-bold text-xl", counterColor)}>
          {isPositive ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
          {roundedR > 0 ? '+' : ''}{roundedR}R
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground flex items-center gap-1">
            <DollarSign className="h-4 w-4" />
            Saldo
          </span>
          <span className="font-semibold">R${account.balance.toLocaleString()}</span>
        </div>

        {account.status !== 'broken' && account.status !== 'paid' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
              <span>Progresso (R)</span>
              <span className={cn("font-bold", isPositive ? "text-success" : "text-destructive")}>
                {roundedR > 0 ? '+' : ''}{roundedR}R
              </span>
            </div>

            {/* Visualização de Retângulos */}
            <div className="flex items-center justify-center gap-1">
              {/* Retângulos negativos (esquerda - vermelho, preenche da direita pra esquerda) */}
              {Array.from({
                length: Math.abs(
                  account.status === 'active' ? config.phase1BreakR :
                  account.status === 'phase2' ? config.phase2BreakR :
                  config.fundedBreakR
                )
              }).map((_, index) => {
                const totalNegative = Math.abs(
                  account.status === 'active' ? config.phase1BreakR :
                  account.status === 'phase2' ? config.phase2BreakR :
                  config.fundedBreakR
                );
                const rValue = -(totalNegative - index);
                const isFilled = roundedR <= rValue;
                return (
                  <div
                    key={`neg-${index}`}
                    className={cn(
                      "h-6 w-3 rounded-sm transition-all duration-300",
                      isFilled ? "bg-destructive" : "bg-secondary"
                    )}
                    title={`${rValue}R`}
                  />
                );
              })}

              {/* Retângulos positivos (direita - verde) */}
              {Array.from({
                length: account.status === 'active' ? config.phase1Target :
                        account.status === 'phase2' ? config.phase2Target :
                        config.payoutTarget
              }).map((_, index) => {
                const rValue = index + 1;
                const isFilled = roundedR >= rValue;
                return (
                  <div
                    key={`pos-${index}`}
                    className={cn(
                      "h-6 w-3 rounded-sm transition-all duration-300",
                      isFilled ? "bg-success" : "bg-secondary"
                    )}
                    title={`+${rValue}R`}
                  />
                );
              })}
            </div>
          </div>
        )}

        {account.payout && (
          <div className="flex items-center justify-between text-sm pt-2 border-t border-border">
            <span className="text-success flex items-center gap-1">
              <Activity className="h-4 w-4" />
              Repasse
            </span>
            <span className="font-bold text-success">R${account.payout.toLocaleString()}</span>
          </div>
        )}

        {/* Histórico de Repasses - Apenas para contas financiadas com histórico */}
        {account.payoutHistory && account.payoutHistory.length > 0 && (
          <div className="pt-2 border-t border-border mt-2">
            <p className="text-xs font-semibold text-muted-foreground mb-1">Histórico de Repasses:</p>
            <div className="space-y-1">
              {account.payoutHistory.map((payout) => (
                <div
                  key={payout.payoutNumber}
                  className={cn(
                    "flex items-center gap-2 text-xs p-1.5 rounded",
                    payout.success ? "bg-success/10" : "bg-destructive/10"
                  )}
                >
                  {payout.success ? (
                    <CheckCircle className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-destructive" />
                  )}
                  <span className={cn(
                    "font-medium",
                    payout.success ? "text-success" : "text-destructive"
                  )}>
                    Financiada ({payout.payoutNumber}º Repasse):
                  </span>
                  <span className="text-muted-foreground">
                    {String(payout.trades).padStart(2, '0')} trade{payout.trades !== 1 ? 's' : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Só renderiza a div se houver algo para mostrar */}
        {(() => {
          const hasPhase1 = account.phase1Trades > 0;
          const hasPhase2 = account.accountType === 'two-phase' && account.phase2Trades > 0;
          const hasFunded = account.fundedTrades > 0;

          const shouldRender =
            (account.status === 'active' && hasPhase1) ||
            (account.status === 'phase2' && (hasPhase1 || hasPhase2)) ||
            (account.status === 'funded' && (hasPhase1 || hasPhase2 || hasFunded)) ||
            ((account.status === 'broken' || account.status === 'paid') && (hasPhase1 || hasPhase2 || hasFunded));

          if (!shouldRender) return null;

          return (
            <div className="text-xs text-muted-foreground pt-1 space-y-0.5">
              {/* Contas FASE 1 (active): mostra apenas contador da fase 1 se > 0 */}
              {account.status === 'active' && hasPhase1 && (
                <div>{String(account.phase1Trades).padStart(2, '0')} trade{account.phase1Trades !== 1 ? 's' : ''} realizado{account.phase1Trades !== 1 ? 's' : ''}</div>
              )}

              {/* Contas FASE 2 (phase2): mostra fase 1 + fase 2 */}
              {account.status === 'phase2' && hasPhase1 && (
                <div>Fase 1: {String(account.phase1Trades).padStart(2, '0')} trade{account.phase1Trades !== 1 ? 's' : ''}</div>
              )}
              {account.status === 'phase2' && hasPhase2 && (
                <div className="font-semibold">{String(account.phase2Trades).padStart(2, '0')} trade{account.phase2Trades !== 1 ? 's' : ''} realizado{account.phase2Trades !== 1 ? 's' : ''}</div>
              )}

              {/* Contas FINANCIADAS: mostra histórico completo */}
              {account.status === 'funded' && hasPhase1 && (
                <div>Fase 1: {String(account.phase1Trades).padStart(2, '0')} trade{account.phase1Trades !== 1 ? 's' : ''}</div>
              )}
              {account.status === 'funded' && hasPhase2 && (
                <div>Fase 2: {String(account.phase2Trades).padStart(2, '0')} trade{account.phase2Trades !== 1 ? 's' : ''}</div>
              )}
              {account.status === 'funded' && hasFunded && (
                <div className="font-semibold">Financiada: {String(account.fundedTrades).padStart(2, '0')} trade{account.fundedTrades !== 1 ? 's' : ''}</div>
              )}

              {/* Contas QUEBRADAS/PAGAS: mostra histórico fixo apenas se > 0 */}
              {(account.status === 'broken' || account.status === 'paid') && hasPhase1 && (
                <div>Fase 1: {String(account.phase1Trades).padStart(2, '0')} trade{account.phase1Trades !== 1 ? 's' : ''}</div>
              )}
              {(account.status === 'broken' || account.status === 'paid') && hasPhase2 && (
                <div>Fase 2: {String(account.phase2Trades).padStart(2, '0')} trade{account.phase2Trades !== 1 ? 's' : ''}</div>
              )}
              {(account.status === 'broken' || account.status === 'paid') && hasFunded && (
                <div>Financiada: {String(account.fundedTrades).padStart(2, '0')} trade{account.fundedTrades !== 1 ? 's' : ''}</div>
              )}
            </div>
          );
        })()}
      </div>
    </Card>
  );
};
