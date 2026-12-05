import { Injectable } from '@nestjs/common';
import { AssetSector } from '../tokens/tokens.service';

export type RiskSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface PortfolioAssetItem {
  mint: string;
  symbol: string;
  name: string;
  imageUrl?: string;
  sector: AssetSector;
  amount: number;
  priceUsd: number;
  valueUsd: number;
  allocationPct: number;
  priceChange24hPct: number;
  poolLiquidityUsd: number;
  volume24hUsd: number;
  poolsCount: number;
  topPoolAddress?: string;
  primaryDex?: string;
  pricingStatus: 'MAJOR' | 'ONCHAIN_POOL' | 'UNPRICED';
  coingeckoCoinId?: string | null;
  riskLevel: RiskSeverity;
  riskNotes: string[];
}

export interface RiskFlag {
  code: string;
  category: 'LIQUIDITY' | 'CONCENTRATION' | 'SECTOR' | 'DATA';
  severity: RiskSeverity;
  title: string;
  impactNote: string;
  affectedSymbol?: string;
}

export interface RiskAssessment {
  riskScore: number;
  riskLevel: RiskSeverity;
  liquidityWarningsCount: number;
  riskFlags: RiskFlag[];
  sectorBreakdown: Array<{
    sector: AssetSector;
    valueUsd: number;
    allocationPct: number;
  }>;
}

@Injectable()
export class RiskEngineService {
  evaluate(assets: PortfolioAssetItem[], totalValueUsd: number): RiskAssessment {
    const riskFlags: RiskFlag[] = [];
    let score = 15; // Baseline market exposure score
    let liquidityWarningsCount = 0;

    // 1. Liquidity Risk & Unpriced Risk per asset
    for (const asset of assets) {
      asset.riskNotes = [];
      asset.riskLevel = 'LOW';

      if (asset.pricingStatus === 'UNPRICED') {
        asset.riskLevel = 'MEDIUM';
        asset.riskNotes.push('No indexed DEX pool found on CoinGecko Onchain');
        continue;
      }

      if (asset.sector === 'Stablecoin' || asset.valueUsd < 1) {
        continue;
      }

      const liq = asset.poolLiquidityUsd;
      const ratio = liq > 0 ? asset.valueUsd / liq : 1;

      if (liq > 0 && (liq < 10_000 || ratio >= 0.1)) {
        asset.riskLevel = 'HIGH';
        liquidityWarningsCount++;
        score += 18;
        const pctStr = (ratio * 100).toFixed(1);
        const note = `${asset.symbol} position ($${asset.valueUsd.toFixed(0)}) represents ${pctStr}% of pool liquidity ($${liq.toFixed(0)}). Selling all at once may cause severe price impact.`;
        asset.riskNotes.push(note);
        riskFlags.push({
          code: `LOW_LIQUIDITY_${asset.symbol}`,
          category: 'LIQUIDITY',
          severity: 'HIGH',
          title: `High Liquidity Risk: ${asset.symbol}`,
          impactNote: note,
          affectedSymbol: asset.symbol,
        });
      } else if (liq > 0 && (liq < 50_000 || ratio >= 0.03)) {
        asset.riskLevel = 'MEDIUM';
        liquidityWarningsCount++;
        score += 8;
        const pctStr = (ratio * 100).toFixed(1);
        const note = `${asset.symbol} has moderate pool depth ($${liq.toFixed(0)} vs $${asset.valueUsd.toFixed(0)} position, ${pctStr}% of pool).`;
        asset.riskNotes.push(note);
        riskFlags.push({
          code: `THIN_LIQUIDITY_${asset.symbol}`,
          category: 'LIQUIDITY',
          severity: 'MEDIUM',
          title: `Moderate Liquidity Depth: ${asset.symbol}`,
          impactNote: note,
          affectedSymbol: asset.symbol,
        });
      }

      if (Math.abs(asset.priceChange24hPct) >= 20) {
        score += 5;
        asset.riskNotes.push(
          `High 24h volatility (${asset.priceChange24hPct.toFixed(1)}%)`,
        );
      }
    }

    // 2. Concentration Risk (non-stablecoin >= 40%)
    for (const asset of assets) {
      if (asset.sector === 'Stablecoin') continue;
      if (asset.allocationPct >= 40) {
        const isHigh = asset.allocationPct >= 55;
        score += isHigh ? 22 : 12;
        const drop20ImpactUsd = totalValueUsd * (asset.allocationPct / 100) * 0.2;
        const portfolioDropPct = asset.allocationPct * 0.2;
        const note = `${asset.symbol} accounts for ${asset.allocationPct.toFixed(1)}% of portfolio. A 20% drop in ${asset.symbol} would reduce total portfolio value by ~${portfolioDropPct.toFixed(1)}% (-$${drop20ImpactUsd.toFixed(0)}).`;
        if (asset.riskLevel === 'LOW') {
          asset.riskLevel = isHigh ? 'HIGH' : 'MEDIUM';
        }
        asset.riskNotes.push(note);
        riskFlags.push({
          code: `HIGH_CONCENTRATION_${asset.symbol}`,
          category: 'CONCENTRATION',
          severity: isHigh ? 'HIGH' : 'MEDIUM',
          title: `Concentration Risk: ${asset.symbol} (${asset.allocationPct.toFixed(1)}%)`,
          impactNote: note,
          affectedSymbol: asset.symbol,
        });
      }
    }

    // 3. Sector Deviation
    const sectorTotals = new Map<AssetSector, number>();
    for (const asset of assets) {
      if (asset.valueUsd <= 0) continue;
      sectorTotals.set(
        asset.sector,
        (sectorTotals.get(asset.sector) ?? 0) + asset.valueUsd,
      );
    }

    const sectorBreakdown = Array.from(sectorTotals.entries())
      .map(([sector, valueUsd]) => ({
        sector,
        valueUsd,
        allocationPct:
          totalValueUsd > 0 ? (valueUsd / totalValueUsd) * 100 : 0,
      }))
      .sort((a, b) => b.valueUsd - a.valueUsd);

    const highVolPct = sectorBreakdown
      .filter((s) =>
        ['Meme Coin', 'AI Token', 'Long-Tail'].includes(s.sector),
      )
      .reduce((acc, s) => acc + s.allocationPct, 0);

    const stablePct =
      sectorBreakdown.find((s) => s.sector === 'Stablecoin')?.allocationPct ?? 0;

    if (highVolPct >= 45 && stablePct < 10) {
      score += 14;
      riskFlags.push({
        code: 'SECTOR_HIGH_VOLATILITY_BIAS',
        category: 'SECTOR',
        severity: 'MEDIUM',
        title: 'High-Volatility Sector Tilt',
        impactNote: `${highVolPct.toFixed(1)}% of portfolio sits in high-volatility sectors (Meme/AI/Long-Tail) while Stablecoins represent only ${stablePct.toFixed(1)}%.`,
      });
    }

    const clampedScore = Math.min(100, Math.max(0, Math.round(score)));
    const riskLevel: RiskSeverity =
      clampedScore >= 65 ? 'HIGH' : clampedScore >= 35 ? 'MEDIUM' : 'LOW';

    return {
      riskScore: clampedScore,
      riskLevel,
      liquidityWarningsCount,
      riskFlags,
      sectorBreakdown,
    };
  }
}
