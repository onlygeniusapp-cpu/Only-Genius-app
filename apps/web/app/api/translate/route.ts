import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { TranslationEngine } from '../../../../../packages/language-intelligence/src/engine';
import type { ContentKind, SupportedLocale, TranslationPolicy } from '../../../../../packages/language-intelligence/src/contracts';
import { SUPPORTED_LOCALES } from '../../../../../packages/language-intelligence/src/contracts';
import { GeniusRuntimeTranslationProvider } from '../../../lib/language/provider';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const contentKinds: ContentKind[] = ['message', 'document', 'lesson', 'research', 'interface', 'caption', 'transcript'];
const maxCharacters = 5000;

function isLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: 'authentication_required' }, { status: 401 });

    const body = await request.json() as Record<string, unknown>;
    const text = typeof body.text === 'string' ? body.text : '';
    const targetLocale = body.targetLocale;
    const sourceLocale = body.sourceLocale;
    const contentKind = body.contentKind;
    const consent = body.externalProcessingConsent === true;
    if (!consent) return NextResponse.json({ error: 'external_processing_consent_required' }, { status: 403 });
    if (!text.trim() || text.length > maxCharacters || !isLocale(targetLocale) || (sourceLocale !== undefined && sourceLocale !== 'und' && !isLocale(sourceLocale)) || !contentKinds.includes(contentKind as ContentKind)) {
      return NextResponse.json({ error: 'invalid_translation_request' }, { status: 400 });
    }

    const provider = new GeniusRuntimeTranslationProvider();
    const policy: TranslationPolicy = {
      enabled: true,
      allowedProviders: ['genius-runtime'],
      allowExternalProcessing: true,
      requireConsentForSensitiveContent: false,
      maxCharacters,
      cacheTtlSeconds: 0,
      requireHumanReviewFor: ['research'],
    };
    const engine = new TranslationEngine({ list: () => [provider] });
    const outcome = await engine.translate({
      request: {
        requestId: randomUUID(),
        contentId: typeof body.contentId === 'string' && body.contentId.length <= 128 ? body.contentId : randomUUID(),
        contentVersion: Number.isInteger(body.contentVersion) && Number(body.contentVersion) > 0 ? Number(body.contentVersion) : 1,
        sourceLocale: sourceLocale === 'und' || sourceLocale === undefined ? 'und' : sourceLocale as SupportedLocale,
        targetLocale,
        contentKind: contentKind as ContentKind,
        text,
        requesterId: user.id,
        contextSummary: typeof body.contextSummary === 'string' ? body.contextSummary.slice(0, 1200) : undefined,
      },
      policy,
      hasSensitiveConsent: true,
    });

    if (outcome.kind === 'translated') return NextResponse.json({ translation: outcome.result });
    if (outcome.kind === 'not_needed') return NextResponse.json({ status: 'not_needed', sourceLocale: outcome.sourceLocale, targetLocale: outcome.targetLocale });
    if (outcome.kind === 'blocked') return NextResponse.json({ error: outcome.reason }, { status: 403 });
    return NextResponse.json({ error: outcome.reason }, { status: outcome.reason === 'no_provider' ? 503 : 502 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'translation_failed';
    const status = message === 'AI_PROVIDER_NOT_CONFIGURED' ? 503 : message === 'authentication_required' ? 401 : 502;
    return NextResponse.json({ error: message === 'AI_PROVIDER_NOT_CONFIGURED' ? 'translation_provider_not_configured' : 'translation_unavailable' }, { status });
  }
}
