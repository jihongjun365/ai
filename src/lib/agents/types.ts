import { z } from 'zod';
export const researchInput = z.object({
  product: z.string().trim().min(2).max(160), market: z.string().trim().min(2).max(100),
  category: z.string().trim().min(1).max(80), selling_cents: z.number().int().min(1).max(100000000),
  cost_cents: z.number().int().min(0).max(100000000), shipping_cents: z.number().int().min(0).max(100000000),
  platform_fee_bps: z.number().int().min(0).max(10000).default(1500),
  test_budget_cents: z.number().int().min(1).max(100000000),
  question: z.string().trim().max(2000).default(''), mode: z.enum(['demo','live']),
});
export type ResearchInput = z.infer<typeof researchInput>;
export const findingSchema = z.object({
  title: z.string().min(1).max(160), summary: z.string().min(1).max(4000),
  claims: z.array(z.object({ statement: z.string().min(1).max(800), source_ids: z.array(z.string().max(80)).max(8) })).max(12),
  recommendations: z.array(z.string().max(800)).max(10), gaps: z.array(z.string().max(800)).max(10),
});
export type Finding = z.infer<typeof findingSchema>;
export { AGENTS } from './registry';
import { AGENTS } from './registry';
export interface AgentRun {
  id:string; owner_id:string; mode:'demo'|'live'; status:'ready'|'running'|'failed'|'completed'|'cancelled';
  input_json:string; model_calls:number; search_calls:number; error:string; lease_token:string|null;
  lease_until:number; created_at:string; model_name:string;
}
export interface AgentStep {
  id:string; run_id:string; agent:string; position:number; status:'pending'|'running'|'completed'|'failed';
  engine:'demo'|'model'|'rules'; output_json:string|null; error:string; attempts:number;
}
export interface Evidence { id:string; run_id:string; title:string; url:string; excerpt:string; kind:'demo'|'search_excerpt'; retrieved_at:string }
export interface AgentTrace { id:number; run_id:string; agent:string; tool:string; status:string; note:string; created_at:string }
export interface AgentDraft { id:string; run_id:string; owner_id:string; title:string; description:string; category:string; budget_cents:number; requirements:string }
export interface RunDetail { run:AgentRun; steps:AgentStep[]; sources:Evidence[]; traces:AgentTrace[]; draft:AgentDraft|null }
export interface AgentList { runs:AgentRun[]; agents:typeof AGENTS; live_ready:boolean; search_ready:boolean; max_model_calls:number; max_search_calls:number }
