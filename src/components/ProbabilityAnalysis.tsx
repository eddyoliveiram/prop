import { SimulationConfig } from "@/types/trading";
import { Card } from "@/components/ui/card";
import { useEffect, useState } from "react";

interface ProbabilityAnalysisProps {
  config: SimulationConfig;
}

// Função auxiliar para calcular probabilidade de sucesso em uma fase
// Usando a fórmula correta do Gambler's Ruin Problem
const calculatePhaseSuccessProbability = (
  winRate: number, // 0-100
  riskRewardRatio: number, // Ex: 2 = 1:2
  targetR: number, // Meta a atingir
  breakR: number // Limite de quebra (negativo)
): number => {
  const p = winRate / 100; // Converte para 0-1 (probabilidade de ganhar)
  const q = 1 - p; // Probabilidade de perder

  // Distâncias em termos de R
  const distanceToTarget = targetR; // Ex: 4R
  const distanceToBreak = Math.abs(breakR); // Ex: |-4| = 4R
  const totalDistance = distanceToTarget + distanceToBreak; // Ex: 8R

  // Posição inicial (no meio entre quebra e meta)
  const startPosition = distanceToBreak; // Começamos a "distanceToBreak" de distância da quebra

  // Fórmula clássica de Gambler's Ruin ajustada para passos assimétricos
  // P(sucesso) = probabilidade de atingir "totalDistance" partindo de "startPosition"

  // Calcular EV (Expected Value) por trade
  // EV = (probabilidade de ganhar × ganho) - (probabilidade de perder × perda)
  // EV = (p × riskRewardRatio) - (q × 1)
  const evPerTrade = (p * riskRewardRatio) - (q * 1);

  // Se EV = 0, jogo é justo (probabilidade proporcional à posição)
  if (Math.abs(evPerTrade) < 0.0001) {
    return startPosition / totalDistance;
  }

  // Fórmula Gambler's Ruin ajustada para passos assimétricos
  // Usando fórmula generalizada:
  // P = (1 - rho^startPosition) / (1 - rho^totalDistance)
  // onde rho = (q * stepDown) / (p * stepUp)

  // effectiveRho considera que:
  // - Cada vitória avança riskRewardRatio R
  // - Cada derrota recua 1R
  const effectiveRho = (q * 1) / (p * riskRewardRatio);

  // Evita overflow/underflow
  if (effectiveRho <= 0 || !isFinite(effectiveRho)) {
    return 0;
  }

  // Posições em termos da unidade base (1R)
  const numerator = 1 - Math.pow(effectiveRho, startPosition);
  const denominator = 1 - Math.pow(effectiveRho, totalDistance);

  // Proteção contra divisão por zero ou valores inválidos
  if (Math.abs(denominator) < 0.0001 || !isFinite(denominator)) {
    return startPosition / totalDistance; // Fallback para caso justo
  }

  let probability = numerator / denominator;

  // Limita entre 0 e 1
  probability = Math.max(0, Math.min(1, probability));

  return probability;
};

export const ProbabilityAnalysis = ({ config }: ProbabilityAnalysisProps) => {
  // Forçar re-cálculo quando config mudar
  const [localConfig, setLocalConfig] = useState(config);

  useEffect(() => {
    console.log('ProbabilityAnalysis - config changed:', {
      winRate: config.winRate,
      riskRewardRatio: config.riskRewardRatio,
      type: typeof config.riskRewardRatio
    });
    setLocalConfig(config);
  }, [config.winRate, config.riskRewardRatio, config.phase1Target, config.phase2Target, config.payoutTarget, config.phase1BreakR, config.phase2BreakR, config.fundedBreakR, config.accountType, config.challengePrice, config.payoutAmount]);

  // Calcular probabilidade para Fase 1
  const phase1Probability = calculatePhaseSuccessProbability(
    localConfig.winRate,
    localConfig.riskRewardRatio,
    localConfig.phase1Target,
    localConfig.phase1BreakR
  );

  // Calcular probabilidade para Fase 2 (se two-phase)
  const phase2Probability = localConfig.accountType === 'two-phase'
    ? calculatePhaseSuccessProbability(
        localConfig.winRate,
        localConfig.riskRewardRatio,
        localConfig.phase2Target,
        localConfig.phase2BreakR
      )
    : 1; // 100% se não tem fase 2

  // Calcular probabilidade para conta Financiada
  const fundedProbability = calculatePhaseSuccessProbability(
    localConfig.winRate,
    localConfig.riskRewardRatio,
    localConfig.payoutTarget,
    localConfig.fundedBreakR
  );

  // Probabilidade total de payout (multiplicação das fases)
  const totalPayoutProbability = phase1Probability * phase2Probability * fundedProbability;

  // EV por conta = (Probabilidade × Valor Repasse) - Custo
  const evPerAccount = (totalPayoutProbability * localConfig.payoutAmount) - localConfig.challengePrice;

  // ROI = (EV / Custo) × 100
  const roi = (evPerAccount / localConfig.challengePrice) * 100;

  // Nome da plataforma baseado no tipo
  const platformName = localConfig.accountType === 'one-phase' ? '1 Fase' : '2 Fases';
  const phaseText = localConfig.accountType === 'one-phase' ? '1 fase' : '2 fases';

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">📈 Análise De Dados</h3>

      {/* Versão Desktop - Tabela */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-2 font-semibold">Custo do teste</th>
              <th className="text-left py-3 px-2 font-semibold">Valor do Repasse</th>
              <th className="text-left py-3 px-2 font-semibold">Fases</th>
              <th className="text-left py-3 px-2 font-semibold">Chance de Repasse</th>
              <th className="text-left py-3 px-2 font-semibold">EV por conta</th>
              <th className="text-left py-3 px-2 font-semibold">ROI (%)</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b hover:bg-muted/50">
              <td className="py-4 px-2">R$ {config.challengePrice.toFixed(0)}</td>
              <td className="py-4 px-2">R$ {config.payoutAmount.toFixed(0)}</td>
              <td className="py-4 px-2">{phaseText}</td>
              <td className="py-4 px-2">
                <span className={`font-semibold ${
                  totalPayoutProbability >= 0.2 ? 'text-success' :
                  totalPayoutProbability >= 0.1 ? 'text-yellow-600' :
                  'text-destructive'
                }`}>
                  {totalPayoutProbability === 0
                    ? '0.0 % (impossível)'
                    : totalPayoutProbability < 0.0001
                    ? `${(totalPayoutProbability * 100).toFixed(4)} % (menor que 0.01%)`
                    : `${(totalPayoutProbability * 100).toFixed(2)} % (1 a cada ${(1 / totalPayoutProbability).toFixed(1)} contas)`
                  }
                </span>
              </td>
              <td className="py-4 px-2">
                <span className={`font-semibold ${evPerAccount >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {evPerAccount >= 0 ? '+' : ''}R$ {evPerAccount.toFixed(2)}
                </span>
              </td>
              <td className="py-4 px-2">
                <span className={`text-lg font-bold ${roi >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {roi.toFixed(2)} %
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Versão Mobile - Cards */}
      <div className="md:hidden space-y-4">
        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
          <div className="flex justify-between items-center pb-2 border-b">
            <span className="font-semibold text-lg">{platformName}</span>
            <span className={`text-xl font-bold ${roi >= 0 ? 'text-success' : 'text-destructive'}`}>
              {roi.toFixed(2)}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Custo do teste</p>
              <p className="font-semibold">R$ {config.challengePrice.toFixed(0)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Payout</p>
              <p className="font-semibold">R$ {config.payoutAmount.toFixed(0)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Fases</p>
              <p className="font-semibold">{phaseText}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Chance de Payout</p>
              <p className={`font-semibold ${
                totalPayoutProbability >= 0.2 ? 'text-success' :
                totalPayoutProbability >= 0.1 ? 'text-yellow-600' :
                'text-destructive'
              }`}>
                {(totalPayoutProbability * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">EV por conta</p>
              <p className={`font-semibold ${evPerAccount >= 0 ? 'text-success' : 'text-destructive'}`}>
                {evPerAccount >= 0 ? '+' : ''}R$ {evPerAccount.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">ROI</p>
              <p className={`font-semibold ${roi >= 0 ? 'text-success' : 'text-destructive'}`}>
                {roi.toFixed(2)}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Detalhamento das Probabilidades */}
      <div className="mt-4 pt-4 border-t">
        <h4 className="text-sm font-semibold mb-2 text-muted-foreground">📊 Detalhamento das Probabilidades:</h4>

        {/* Parâmetros do Sistema */}
        <div className="mb-3 p-3 bg-muted/30 rounded-lg">
          <p className="text-sm font-semibold mb-1">Parâmetros do Sistema:</p>
          <p className="text-sm text-muted-foreground">
            <strong>Taxa de Acerto:</strong> {config.winRate}% | <strong>Risco/Retorno:</strong> 1:{config.riskRewardRatio}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div className="bg-blue-500/10 rounded p-3">
            <p className="text-sm text-muted-foreground mb-1">Fase 1</p>
            <p className="font-semibold text-blue-600">{(phase1Probability * 100).toFixed(1)}%</p>
            <p className="text-sm text-muted-foreground mt-1">
              Meta: {config.phase1Target}R | Quebra: {config.phase1BreakR}R
            </p>
          </div>

          {config.accountType === 'two-phase' && (
            <div className="bg-purple-500/10 rounded p-3">
              <p className="text-sm text-muted-foreground mb-1">Fase 2</p>
              <p className="font-semibold text-purple-600">{(phase2Probability * 100).toFixed(1)}%</p>
              <p className="text-sm text-muted-foreground mt-1">
                Meta: {config.phase2Target}R | Quebra: {config.phase2BreakR}R
              </p>
            </div>
          )}

          <div className="bg-green-500/10 rounded p-3">
            <p className="text-sm text-muted-foreground mb-1">Conta Financiada</p>
            <p className="font-semibold text-green-600">{(fundedProbability * 100).toFixed(1)}%</p>
            <p className="text-sm text-muted-foreground mt-1">
              Meta: {config.payoutTarget}R | Quebra: {config.fundedBreakR}R
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
