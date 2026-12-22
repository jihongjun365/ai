// 需求评分 verdict 的展示元数据（与 /verify 的判定徽章风格一致）。
export type Verdict = 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL';

export function scoreDemandMeta(verdict: Verdict): { label: string; className: string } {
  switch (verdict) {
    case 'GREENLIGHT':
      return { label: '强推', className: 'bg-emerald-100 text-emerald-700' };
    case 'GO':
      return { label: '可行', className: 'bg-indigo-100 text-indigo-700' };
    case 'FIX':
      return { label: '需改造', className: 'bg-amber-100 text-amber-700' };
    default:
      return { label: '放弃', className: 'bg-red-100 text-red-700' };
  }
}
