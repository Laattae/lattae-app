const SOURCE_NAMES = { HANKYUNG: '한국경제' };
/** 뉴스 출처를 피드 카드의 프로필(이름과 아바타 글자)로 바꾼다. 로고 데이터가 없어 첫 글자를 아바타로 쓴다. */
export function sourceProfile(source) {
    const raw = (source ?? '').trim();
    const name = SOURCE_NAMES[raw] ?? (raw || '뉴스');
    return { name, initial: Array.from(name)[0].toUpperCase() };
}
