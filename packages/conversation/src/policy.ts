import type { ConversationContextPolicy, ConversationRole } from './contracts';
export function canReadConversation(role:ConversationRole|null):boolean { return role==='owner'||role==='editor'||role==='viewer'; }
export function canWriteConversation(role:ConversationRole|null):boolean { return role==='owner'||role==='editor'; }
export function resolveContextSources(policy:ConversationContextPolicy, selected:string[]):string[] {
 if(policy==='none') return []; return [...new Set(selected.filter(id=>id.trim().length>0))];
}
export function validateUserMessage(content:string):{ok:true}|{ok:false;reason:'empty_message'|'message_too_long'} {
 if(!content.trim()) return {ok:false,reason:'empty_message'};
 if(content.length>100000) return {ok:false,reason:'message_too_long'};
 return {ok:true};
}
