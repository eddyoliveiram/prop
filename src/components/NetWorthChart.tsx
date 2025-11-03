import { Card } from "@/components/ui/card";
import { SimulationHistory } from "@/types/trading";
import { TrendingUp, TrendingDown } from "lucide-react";

interface NetWorthChartProps {
  history: SimulationHistory[];
}

export const NetWorthChart = ({ history }: NetWorthChartProps) => {
  if (history.length === 0) {
    return (
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">📈 Crescimento do Patrimônio</h2>
        <p className="text-sm text-muted-foreground">
          Nenhum dado disponível ainda. Complete simulações para ver o gráfico de crescimento.
        </p>
      </Card>
    );
  }

  // Calcular patrimônio líquido acumulado ao longo do tempo
  const chartData = history.map((round, index) => {
    const cumulativeInvested = history
      .slice(0, index + 1)
      .reduce((sum, h) => sum + h.totalInvested, 0);
    const cumulativePaidOut = history
      .slice(0, index + 1)
      .reduce((sum, h) => sum + h.totalPaidOut, 0);
    const netWorth = cumulativePaidOut - cumulativeInvested;

    return {
      round: round.roundNumber,
      netWorth,
      invested: cumulativeInvested,
      paidOut: cumulativePaidOut,
    };
  });

  const finalNetWorth = chartData[chartData.length - 1].netWorth;
  const isProfit = finalNetWorth >= 0;

  // Encontrar valores mínimo e máximo para escala
  const minValue = Math.min(0, ...chartData.map(d => d.netWorth));
  const maxValue = Math.max(0, ...chartData.map(d => d.netWorth));
  const range = maxValue - minValue;

  // Função para calcular a posição no gráfico (0-100%)
  const getYPosition = (value: number) => {
    if (range === 0) return 50;
    return 100 - ((value - minValue) / range) * 100;
  };

  // Criar pontos para a linha do gráfico
  const svgWidth = 100; // percentual

  // Calcular a posição da linha zero
  const zeroLineY = getYPosition(0);

  // Criar segmentos de linha com cores dinâmicas
  const lineSegments = chartData.slice(0, -1).map((data, index) => {
    const nextData = chartData[index + 1];
    const x1 = (index / (chartData.length - 1)) * svgWidth;
    const y1 = getYPosition(data.netWorth);
    const x2 = ((index + 1) / (chartData.length - 1)) * svgWidth;
    const y2 = getYPosition(nextData.netWorth);

    // Determinar a cor do segmento baseado na média dos dois pontos
    const avgValue = (data.netWorth + nextData.netWorth) / 2;
    const color = avgValue >= 0 ? "rgb(34, 197, 94)" : "rgb(239, 68, 68)";

    return { x1, y1, x2, y2, color, value: avgValue };
  });

  // Criar áreas preenchidas com cores dinâmicas
  const createGradientAreas = () => {
    const areas: JSX.Element[] = [];

    for (let i = 0; i < chartData.length - 1; i++) {
      const data = chartData[i];
      const nextData = chartData[i + 1];
      const x1 = (i / (chartData.length - 1)) * svgWidth;
      const y1 = getYPosition(data.netWorth);
      const x2 = ((i + 1) / (chartData.length - 1)) * svgWidth;
      const y2 = getYPosition(nextData.netWorth);

      // Cor da área baseada na média dos dois pontos
      const avgValue = (data.netWorth + nextData.netWorth) / 2;
      const fillColor = avgValue >= 0
        ? "rgba(34, 197, 94, 0.15)"
        : "rgba(239, 68, 68, 0.15)";

      areas.push(
        <polygon
          key={`area-${i}`}
          points={`${x1},${zeroLineY} ${x1},${y1} ${x2},${y2} ${x2},${zeroLineY}`}
          fill={fillColor}
        />
      );
    }

    return areas;
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-semibold mb-2">📈 Crescimento do Patrimônio Líquido</h2>
            <p className="text-sm text-muted-foreground">
              Evolução acumulada ao longo de {history.length} rodada{history.length > 1 ? 's' : ''}
            </p>
          </div>
          <div className={`text-right ${isProfit ? 'text-success' : 'text-destructive'}`}>
            <div className="flex items-center gap-2">
              {isProfit ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
              <span className="text-2xl font-bold">
                R${Math.abs(finalNetWorth).toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Patrimônio Final</p>
          </div>
        </div>

        {/* Gráfico SVG */}
        <div className="relative w-full h-64 bg-muted/30 rounded-lg p-4">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            {/* Linha zero (eixo X) */}
            <line
              x1="0"
              y1={zeroLineY}
              x2="100"
              y2={zeroLineY}
              stroke="currentColor"
              strokeWidth="0.2"
              strokeDasharray="2,2"
              className="text-muted-foreground/50"
            />

            {/* Áreas preenchidas com cores dinâmicas */}
            {createGradientAreas()}

            {/* Segmentos de linha com cores dinâmicas */}
            {lineSegments.map((segment, index) => (
              <line
                key={`segment-${index}`}
                x1={segment.x1}
                y1={segment.y1}
                x2={segment.x2}
                y2={segment.y2}
                stroke={segment.color}
                strokeWidth="0.8"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {/* Pontos no gráfico */}
            {chartData.map((data, index) => {
              const x = (index / (chartData.length - 1)) * svgWidth;
              const y = getYPosition(data.netWorth);
              return (
                <circle
                  key={index}
                  cx={x}
                  cy={y}
                  r="1.2"
                  fill={data.netWorth >= 0 ? "rgb(34, 197, 94)" : "rgb(239, 68, 68)"}
                  stroke="white"
                  strokeWidth="0.3"
                  className="hover:r-2 transition-all"
                >
                  <title>
                    Rodada {data.round}: R${data.netWorth.toLocaleString()}
                  </title>
                </circle>
              );
            })}
          </svg>

          {/* Labels do eixo Y */}
          <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-muted-foreground py-4">
            <span>R${maxValue.toLocaleString()}</span>
            <span>R$0</span>
            <span>R${minValue.toLocaleString()}</span>
          </div>
        </div>

        {/* Legenda */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">Total Investido</p>
            <p className="text-lg font-semibold text-blue-600">
              R${chartData[chartData.length - 1].invested.toLocaleString()}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">Total Recebido</p>
            <p className="text-lg font-semibold text-green-600">
              R${chartData[chartData.length - 1].paidOut.toLocaleString()}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">Lucro/Prejuízo</p>
            <p className={`text-lg font-semibold ${isProfit ? 'text-success' : 'text-destructive'}`}>
              R${finalNetWorth.toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
