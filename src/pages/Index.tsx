import { Button } from "@/components/ui/button";
import { AccountCard } from "@/components/AccountCard";
import { StatsPanel } from "@/components/StatsPanel";
import { NetWorthChart } from "@/components/NetWorthChart";
import { ProbabilityAnalysis } from "@/components/ProbabilityAnalysis";
import { Footer } from "@/components/Footer";
import { useTradeSimulation } from "@/hooks/useTradeSimulation";
import { Play, RotateCcw, Trash2, Pause, Zap, Settings } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect, useRef } from "react";

const Index = () => {
  const { accounts, stats, config, history, executeTrade, resetSimulation, updateConfig } = useTradeSimulation();
  const [showConfig, setShowConfig] = useState(true);
  const [isAutoTrading, setIsAutoTrading] = useState(false);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const autoTradeIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const hasActiveAccounts = accounts.some(
    (a) => a.status !== 'broken' && a.status !== 'paid'
  );

  // Função para iniciar/parar auto trading
  const toggleAutoTrading = () => {
    if (isAutoTrading) {
      // Parar auto trading
      if (autoTradeIntervalRef.current) {
        clearInterval(autoTradeIntervalRef.current);
        autoTradeIntervalRef.current = null;
      }
      setIsAutoTrading(false);
    } else {
      // Iniciar auto trading
      setIsAutoTrading(true);
      autoTradeIntervalRef.current = setInterval(() => {
        executeTrade();
      }, 500); // 500ms = meio segundo
    }
  };

  // Limpar intervalo quando o componente desmontar ou quando não houver contas ativas
  useEffect(() => {
    if (!hasActiveAccounts && isAutoTrading) {
      if (autoTradeIntervalRef.current) {
        clearInterval(autoTradeIntervalRef.current);
        autoTradeIntervalRef.current = null;
      }
      setIsAutoTrading(false);
    }
  }, [hasActiveAccounts, isAutoTrading]);

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      if (autoTradeIntervalRef.current) {
        clearInterval(autoTradeIntervalRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="relative">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
            {/* Imagem do Hugão */}
            <Dialog open={isImageOpen} onOpenChange={setIsImageOpen}>
              <DialogTrigger asChild>
      
              </DialogTrigger>
              <DialogContent className="max-w-[90vw] max-h-[90vh] p-2 bg-transparent border-none overflow-auto">
          
              </DialogContent>
            </Dialog>

            {/* Título e Descrição */}
            <div className="text-center md:text-left space-y-4 flex-1">
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-black bg-gradient-primary bg-clip-text text-transparent tracking-wider leading-tight" style={{ fontFamily: "'Orbitron', sans-serif" }}>
                 Prop Firm Simulator 
              </h1>
              <p className="text-muted-foreground text-lg md:text-xl lg:text-2xl max-w-5xl font-medium leading-relaxed tracking-wider" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                Análise e simulação de desempenho de contas em mesas proprietárias 🚀
              </p>
            </div>
          </div>
        </div>

        {/* Stats Panel */}
        <StatsPanel stats={stats} />

        {/* Configuration Panel */}
        <Card className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Configurações
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowConfig(!showConfig)}
            >
              {showConfig ? 'Ocultar' : 'Mostrar'}
            </Button>
          </div>

          {showConfig && (
            <div className="space-y-6">
              {/* Tipo de Conta */}
              <div>
                <h3 className="text-sm font-semibold mb-3 text-purple-600">📋 Tipo de Conta</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="accountType">Tipo</Label>
                    <Select
                      value={config.accountType}
                      onValueChange={(value: 'one-phase' | 'two-phase') =>
                        updateConfig({ ...config, accountType: value })
                      }
                    >
                      <SelectTrigger id="accountType">
                        <SelectValue placeholder="Selecione o tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="one-phase">1 Fase</SelectItem>
                        <SelectItem value="two-phase">2 Fases</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Sistema de Trading */}
              <div>
                <h3 className="text-sm font-semibold mb-3 text-primary">⚙️ Sistema de Trading</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="winRate">Taxa de Acerto (%)</Label>
                    <Input
                      id="winRate"
                      type="number"
                      value={config.winRate}
                      onChange={(e) => updateConfig({ ...config, winRate: Number(e.target.value) })}
                      min={0}
                      max={100}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="riskRewardRatio">Risco:Retorno (X:1)</Label>
                    <Input
                      id="riskRewardRatio"
                      type="number"
                      value={config.riskRewardRatio}
                      onChange={(e) => {
                        const newValue = Number(e.target.value);
                        console.log('Risco:Retorno onChange:', newValue);
                        updateConfig({ ...config, riskRewardRatio: newValue });
                      }}
                      min={0.1}
                      step={0.1}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="numberOfAccounts">Quantidade de Contas</Label>
                    <Input
                      id="numberOfAccounts"
                      type="number"
                      value={config.numberOfAccounts}
                      onChange={(e) => updateConfig({ ...config, numberOfAccounts: Number(e.target.value) })}
                      min={1}
                      max={100}
                    />
                  </div>
                </div>
              </div>

              {/* Metas de Progresso - Condicionais */}
              <div>
                <h3 className="text-sm font-semibold mb-3 text-success">🎯 Metas de Progresso</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Fase 1 - Aparece para one-phase e two-phase */}
                  {(config.accountType === 'one-phase' || config.accountType === 'two-phase') && (
                    <div className="space-y-2">
                      <Label htmlFor="phase1Target">Meta Fase 1 (R)</Label>
                      <Input
                        id="phase1Target"
                        type="number"
                        value={config.phase1Target}
                        onChange={(e) => updateConfig({ ...config, phase1Target: Number(e.target.value) })}
                        min={1}
                      />
                    </div>
                  )}

                  {/* Fase 2 - Aparece APENAS para two-phase */}
                  {config.accountType === 'two-phase' && (
                    <div className="space-y-2">
                      <Label htmlFor="phase2Target">Meta Fase 2 (R)</Label>
                      <Input
                        id="phase2Target"
                        type="number"
                        value={config.phase2Target}
                        onChange={(e) => updateConfig({ ...config, phase2Target: Number(e.target.value) })}
                        min={1}
                      />
                    </div>
                  )}

                  {/* Meta Repasse - Aparece para todos */}
                  <div className="space-y-2">
                    <Label htmlFor="payoutTarget">Meta Repasse (R)</Label>
                    <Input
                      id="payoutTarget"
                      type="number"
                      value={config.payoutTarget}
                      onChange={(e) => updateConfig({ ...config, payoutTarget: Number(e.target.value) })}
                      min={1}
                    />
                  </div>
                </div>
              </div>

              {/* Limites de Quebra - Condicionais */}
              <div>
                <h3 className="text-sm font-semibold mb-3 text-destructive">⚠️ Limites de Quebra</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Quebra Fase 1 - Aparece para one-phase e two-phase */}
                  {(config.accountType === 'one-phase' || config.accountType === 'two-phase') && (
                    <div className="space-y-2">
                      <Label htmlFor="phase1BreakR">Quebra Fase 1 (R)</Label>
                      <Input
                        id="phase1BreakR"
                        type="number"
                        value={config.phase1BreakR}
                        onChange={(e) => updateConfig({ ...config, phase1BreakR: Number(e.target.value) })}
                        max={-1}
                      />
                    </div>
                  )}

                  {/* Quebra Fase 2 - Aparece APENAS para two-phase */}
                  {config.accountType === 'two-phase' && (
                    <div className="space-y-2">
                      <Label htmlFor="phase2BreakR">Quebra Fase 2 (R)</Label>
                      <Input
                        id="phase2BreakR"
                        type="number"
                        value={config.phase2BreakR}
                        onChange={(e) => updateConfig({ ...config, phase2BreakR: Number(e.target.value) })}
                        max={-1}
                      />
                    </div>
                  )}

                  {/* Quebra Financiada - Aparece para todos */}
                  <div className="space-y-2">
                    <Label htmlFor="fundedBreakR">Quebra Financiada (R)</Label>
                    <Input
                      id="fundedBreakR"
                      type="number"
                      value={config.fundedBreakR}
                      onChange={(e) => updateConfig({ ...config, fundedBreakR: Number(e.target.value) })}
                      max={-1}
                    />
                  </div>
                </div>
              </div>

              {/* Financeiro */}
              <div>
                <h3 className="text-sm font-semibold mb-3 text-blue-600">💰 Valores Financeiros</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="challengePrice">Preço do Desafio ($)</Label>
                    <Input
                      id="challengePrice"
                      type="number"
                      value={config.challengePrice}
                      onChange={(e) => updateConfig({ ...config, challengePrice: Number(e.target.value) })}
                      min={1}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payoutAmount">Valor do Repasse ($)</Label>
                    <Input
                      id="payoutAmount"
                      type="number"
                      value={config.payoutAmount}
                      onChange={(e) => updateConfig({ ...config, payoutAmount: Number(e.target.value) })}
                      min={1}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Probability Analysis */}
        <ProbabilityAnalysis
          key={JSON.stringify(config)}
          config={config}
        />

        {/* Simulation History */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">📊 Histórico de Simulações</h3>
          {history.length > 0 ? (
            <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="bg-primary/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Total de Rodadas</p>
                <p className="text-2xl font-bold text-primary">{history.length}</p>
              </div>

              <div className="bg-blue-500/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Total Investido</p>
                <p className="text-2xl font-bold text-blue-600">R${history.reduce((sum, h) => sum + h.totalInvested, 0).toLocaleString()}</p>
              </div>

              <div className="bg-green-500/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Total Recebido</p>
                <p className="text-2xl font-bold text-green-600">R${history.reduce((sum, h) => sum + h.totalPaidOut, 0).toLocaleString()}</p>
              </div>

              <div className={`${
                (history.reduce((sum, h) => sum + h.totalPaidOut, 0) - history.reduce((sum, h) => sum + h.totalInvested, 0)) >= 0
                  ? 'bg-success/10'
                  : 'bg-destructive/10'
              } rounded-lg p-3`}>
                <p className="text-xs text-muted-foreground mb-1">Resultado Líquido</p>
                <p className={`text-2xl font-bold ${
                  (history.reduce((sum, h) => sum + h.totalPaidOut, 0) - history.reduce((sum, h) => sum + h.totalInvested, 0)) >= 0
                    ? 'text-success'
                    : 'text-destructive'
                }`}>
                  R${(history.reduce((sum, h) => sum + h.totalPaidOut, 0) - history.reduce((sum, h) => sum + h.totalInvested, 0)).toLocaleString()}
                </p>
              </div>

              <div className={`${
                ((history.reduce((sum, h) => sum + h.totalPaidOut, 0) - history.reduce((sum, h) => sum + h.totalInvested, 0)) / history.reduce((sum, h) => sum + h.totalInvested, 0) * 100) >= 0
                  ? 'bg-success/10'
                  : 'bg-destructive/10'
              } rounded-lg p-3`}>
                <p className="text-xs text-muted-foreground mb-1">ROI Acumulado</p>
                <p className={`text-2xl font-bold ${
                  ((history.reduce((sum, h) => sum + h.totalPaidOut, 0) - history.reduce((sum, h) => sum + h.totalInvested, 0)) / history.reduce((sum, h) => sum + h.totalInvested, 0) * 100) >= 0
                    ? 'text-success'
                    : 'text-destructive'
                }`}>
                  {((history.reduce((sum, h) => sum + h.totalPaidOut, 0) - history.reduce((sum, h) => sum + h.totalInvested, 0)) / history.reduce((sum, h) => sum + h.totalInvested, 0) * 100).toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="bg-destructive/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Contas Quebradas</p>
                <p className="text-xl font-bold text-destructive">{history.reduce((sum, h) => sum + h.brokenAccounts, 0)}</p>
              </div>

              <div className="bg-success/10 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Contas Pagas</p>
                <p className="text-xl font-bold text-success">{history.reduce((sum, h) => sum + h.paidAccounts, 0)}</p>
              </div>
            </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma simulação finalizada ainda. Complete um ciclo para ver as estatísticas.</p>
          )}
        </Card>

        {/* Net Worth Chart */}
        <NetWorthChart history={history} />

        {/* Controls */}
        <div className="flex flex-wrap justify-center gap-4">
          <Button
            size="lg"
            onClick={executeTrade}
            disabled={!hasActiveAccounts || isAutoTrading}
            variant="outline"
          >
            <Play className="mr-2 h-5 w-5" />
            Executar Trade Manual
          </Button>
          <Button
            size="lg"
            onClick={toggleAutoTrading}
            disabled={!hasActiveAccounts && !isAutoTrading}
            className={isAutoTrading ? "bg-orange-500 hover:bg-orange-600" : "bg-gradient-primary shadow-glow hover:shadow-lg transition-all"}
          >
            {isAutoTrading ? (
              <>
                <Pause className="mr-2 h-5 w-5" />
                Parar Auto Trading
              </>
            ) : (
              <>
                <Zap className="mr-2 h-5 w-5" />
                Iniciar Auto Trading
              </>
            )}
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => resetSimulation(false)}
            disabled={isAutoTrading}
          >
            <RotateCcw className="mr-2 h-5 w-5" />
            Reiniciar (Manter Histórico)
          </Button>
          <Button
            size="lg"
            variant="destructive"
            onClick={() => resetSimulation(true)}
            disabled={isAutoTrading}
          >
            <Trash2 className="mr-2 h-5 w-5" />
            Reiniciar (Limpar Tudo)
          </Button>
        </div>

        {/* Accounts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {accounts.map((account) => (
            <AccountCard key={account.id} account={account} config={config} />
          ))}
        </div>

        {/* Footer */}
        <Footer />

      </div>
    </div>
  );
};

export default Index;
