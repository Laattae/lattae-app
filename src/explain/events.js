export function createExplanationEvent(move, type, sessionId, sequence, extra = {}, now = new Date()) {
    const live = move.provenance === 'live';
    return {
        eventId: crypto.randomUUID(), sessionId, moveId: move.id,
        // 예시 데이터에는 실제 생성 기록이 없다. 있는 것처럼 보내지 않는다.
        explanationRunId: live ? move.explanationRunId ?? null : null,
        explainVersion: live ? move.explainVersion ?? null : null,
        generator: live ? move.generator ?? null : null,
        provenance: live ? 'live' : 'mock', type,
        value: type === 'feedback' ? extra.value ?? 'none' : null,
        evidenceId: type === 'evidence_click' ? (extra.evidenceId ?? '').slice(0, 100) || 'unknown' : null,
        occurredAt: now.toISOString(), sequence,
    };
}
