import { describe, expect, it } from 'vitest';
import { assessModel, complexityQualityFloor, rankModels } from '../src/selection';
import { validateBenchmarkMetrics } from '../src/protocol';
import type { BenchmarkResult, ModelArtifact, TaskRequest } from '../src/contracts';
const artifact: ModelArtifact = { id:'model-a', provider:'local', family:'test', version:'1', license:'Apache-2.0', modalities:['text'], capabilities:['text.reasoning'], platforms:['android'], runtimeIds:['cactus'], verified:true };
const result: BenchmarkResult = { id:'b1', modelId:'model-a', modelRevision:'1', task:'reasoning', datasetId:'reasoning-smoke', datasetVersion:'1', protocolVersion:'1.0.0', deviceId:'device-a', runtimeId:'cactus', runtimeVersion:'1', measuredAt:'2026-12-05T00:00:00Z', limitations:[], metrics:[{name:'quality',value:0.9,unit:'score_0_1',status:'measured',sampleCount:100},{name:'firstTokenMs',value:400,unit:'ms',status:'measured',sampleCount:100}] };
const request: TaskRequest = { task:'reasoning', requiredCapabilities:['text.reasoning'], complexity:4, minimumQuality:0.8, maxLatencyMs:1000, preferLocal:true };
describe('model intelligence', () => {
 it('admits only verified models with matching, measured evidence', () => expect(assessModel(artifact,[result],request).eligible).toBe(true));
 it('fails closed when no task benchmark exists', () => expect(assessModel(artifact,[],request).reasons).toContain('no_matching_benchmark'));
 it('does not accept a benchmark for a different model revision', () => expect(assessModel({...artifact,version:'2'},[result],request).eligible).toBe(false));
 it('requires every declared capability', () => expect(assessModel(artifact,[result],{...request,requiredCapabilities:['text.reasoning','vision']}).reasons).toContain('required_capability_missing'));
 it('ranks eligible candidates before ineligible ones', () => expect(rankModels([artifact,{...artifact,id:'unverified',verified:false}],[result],request)[0].modelId).toBe('model-a'));
 it('provides increasing quality floors for more complex tasks', () => expect(complexityQualityFloor(5)).toBeGreaterThan(complexityQualityFloor(2)));
 it('validates measured metric sample counts and percentiles', () => expect(validateBenchmarkMetrics([{name:'quality',value:0.8,unit:'score',status:'measured',p50:9,p95:4}])).toContain('invalid_percentiles:quality'));
});
