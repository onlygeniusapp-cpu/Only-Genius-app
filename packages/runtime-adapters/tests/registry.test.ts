import { describe, expect, it } from 'vitest';
import { selectRuntime, type RuntimeDescriptor } from '../src/registry';
const runtimes: RuntimeDescriptor[] = [
 {key:'jan-local',kind:'jan',endpoint:'http://127.0.0.1:1337',local:true,enabled:true,capabilities:['text_generation','reasoning'],supportedPlatforms:['windows','linux'],health:'healthy'},
 {key:'cactus-mobile',kind:'cactus',endpoint:'local://cactus',local:true,enabled:true,capabilities:['tool_calling','audio_transcription','vision'],supportedPlatforms:['android','wasm'],health:'healthy'},
 {key:'cloud',kind:'cloud_provider',endpoint:'https://provider.invalid',local:false,enabled:true,capabilities:['text_generation','reasoning','tool_calling'],supportedPlatforms:['server'],health:'healthy'},
];
describe('runtime selection',()=>{
 it('prefers local runtime only when it has all requested capabilities',()=>expect(selectRuntime(runtimes,{mode:'local_first',required:['tool_calling'],allowLocal:true,allowCloud:true})?.key).toBe('cactus-mobile'));
 it('does not silently use cloud when cloud is disallowed',()=>expect(selectRuntime(runtimes,{mode:'local_first',required:['tool_calling','reasoning'],allowLocal:true,allowCloud:false})).toBeNull());
});
