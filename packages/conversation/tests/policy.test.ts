import {describe,expect,it} from 'vitest';
import {canReadConversation,canWriteConversation,resolveContextSources,validateUserMessage} from '../src/policy';
describe('conversation policies',()=>{
 it('viewer reads but cannot write',()=>{expect(canReadConversation('viewer')).toBe(true);expect(canWriteConversation('viewer')).toBe(false)});
 it('editor can write',()=>expect(canWriteConversation('editor')).toBe(true));
 it('does not inject memory implicitly',()=>{expect(resolveContextSources('authorized_memory',[])).toEqual([]);expect(resolveContextSources('none',['m1'])).toEqual([])});
 it('deduplicates explicit context ids',()=>expect(resolveContextSources('explicit_only',['a','a',' '])).toEqual(['a']));
 it('rejects empty and oversized messages',()=>{expect(validateUserMessage(' ')).toEqual({ok:false,reason:'empty_message'});expect(validateUserMessage('x'.repeat(100001))).toEqual({ok:false,reason:'message_too_long'})});
});
