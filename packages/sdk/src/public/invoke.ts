import type { HttpClient } from '../http.ts';
import type { AgentPromptResponse } from '../types.ts';

export interface AgentPromptImage {
	type: 'image';
	data: string;
	mimeType: string;
	/** Optional original filename, surfaced on the projected `file` part. */
	filename?: string;
}

/** Reasoning effort for a prompt; mirrors the runtime's `ThinkingLevel`. */
export type AgentThinkingLevel = 'off' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh';

/** Options for one direct-agent prompt. */
export interface AgentPromptOptions {
	message: string;
	images?: AgentPromptImage[];
	signal?: AbortSignal;
	/** Per-call model override for this prompt (overrides the agent default). */
	model?: string;
	/** Per-call reasoning effort for this prompt (overrides the agent default). */
	thinkingLevel?: AgentThinkingLevel;
}

/** Result of admitting one agent prompt. All fields are server-provided. */
export interface AgentSendResult {
	/** Fully resolved DS-compatible stream URL for observing the agent instance's events. */
	streamUrl: string;
	/**
	 * Opaque DS stream offset captured at admission. Reading `streamUrl` from
	 * this offset yields exactly this prompt's events.
	 */
	offset: string;
	/** Correlates the admitted prompt with its attached agent events. */
	submissionId: string;
}

/** Result of one agent prompt that waited for the terminal result. */
export interface AgentPromptResult extends AgentSendResult {
	/** Terminal result of the prompt. */
	result: AgentPromptResponse;
}

export async function promptAgent(
	http: HttpClient,
	name: string,
	id: string,
	options: AgentPromptOptions,
): Promise<AgentPromptResult> {
	const path = `/agents/${encodeURIComponent(name)}/${encodeURIComponent(id)}?wait=result`;
	return http.json<AgentPromptResult>({
		method: 'POST',
		path,
		body: {
			message: options.message,
			...(options.images ? { images: options.images } : {}),
			...(options.model ? { model: options.model } : {}),
			...(options.thinkingLevel ? { thinkingLevel: options.thinkingLevel } : {}),
		},
		signal: options.signal,
	});
}

export async function sendAgent(
	http: HttpClient,
	name: string,
	id: string,
	options: AgentPromptOptions,
): Promise<AgentSendResult> {
	return http.json<AgentSendResult>({
		method: 'POST',
		path: `/agents/${encodeURIComponent(name)}/${encodeURIComponent(id)}`,
		body: {
			message: options.message,
			...(options.images ? { images: options.images } : {}),
			...(options.model ? { model: options.model } : {}),
			...(options.thinkingLevel ? { thinkingLevel: options.thinkingLevel } : {}),
		},
		signal: options.signal,
	});
}

/** Result of a remote abort request for one agent instance. */
export interface AgentAbortResult {
	/** Whether an in-flight turn was found and signalled to abort. */
	aborted: boolean;
	/** Number of in-flight submissions signalled (0 when the instance was idle). */
	count: number;
}

/**
 * Abort the in-flight turn for an agent instance, if any. Resolves once the
 * server has signalled the abort (the turn settles asynchronously). Idempotent
 * on an idle instance — resolves with `{ aborted: false, count: 0 }`.
 */
export async function abortAgent(
	http: HttpClient,
	name: string,
	id: string,
	options: { signal?: AbortSignal } = {},
): Promise<AgentAbortResult> {
	return http.json<AgentAbortResult>({
		method: 'POST',
		path: `/agents/${encodeURIComponent(name)}/${encodeURIComponent(id)}/abort`,
		signal: options.signal,
	});
}
