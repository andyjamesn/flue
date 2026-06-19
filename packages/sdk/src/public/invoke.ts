import type { HttpClient } from '../http.ts';

/** Reasoning effort for a prompt; mirrors the runtime's `ThinkingLevel`. */
export type AgentThinkingLevel = 'off' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh';

/** Options for one direct-agent prompt. */
export interface AgentPromptOptions {
	message: string;
	signal?: AbortSignal;
	/** Per-call model override for this prompt (overrides the agent default). */
	model?: string;
	/** Per-call reasoning effort for this prompt (overrides the agent default). */
	thinkingLevel?: AgentThinkingLevel;
}

export type AgentPromptResult = { result: unknown; streamUrl: string; offset: string };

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
): Promise<{ streamUrl: string; offset: string }> {
	return http.json({
		method: 'POST',
		path: `/agents/${encodeURIComponent(name)}/${encodeURIComponent(id)}`,
		body: {
			message: options.message,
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
