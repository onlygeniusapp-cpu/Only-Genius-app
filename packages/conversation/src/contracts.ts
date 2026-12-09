export type ConversationStatus = 'active' | 'archived' | 'deleted';
export type ConversationContextPolicy = 'none' | 'explicit_only' | 'authorized_memory';
export type ConversationRole = 'owner' | 'editor' | 'viewer';
export type MessageSenderType = 'user' | 'assistant' | 'agent' | 'system';
export type MessageStatus = 'pending' | 'streaming' | 'complete' | 'failed' | 'redacted';
export interface Conversation { id:string; ownerUserId:string; moduleKey:string; title:string; visibility:'private'|'collaborative'; status:ConversationStatus; contextPolicy:ConversationContextPolicy; createdAt:string; updatedAt:string; lastMessageAt:string|null }
export interface ConversationMessage { id:string; conversationId:string; senderUserId:string|null; senderType:MessageSenderType; agentKey?:string; content:string; contentFormat:'plain'|'markdown'|'structured'; status:MessageStatus; clientMessageId?:string; createdAt:string }
export interface CreateConversationInput { moduleKey:string; title?:string; contextPolicy?:ConversationContextPolicy }
export interface AppendUserMessageInput { conversationId:string; content:string; clientMessageId:string; contentFormat?:'plain'|'markdown' }
